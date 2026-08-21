import { randomBytes } from "node:crypto";
import type { Order, OrderItem, PaymentStatus } from "@/lib/types";
import { generateOrderReference } from "@/lib/format";
import { uid } from "@/lib/utils";
import { clearCart, computeTotals, resolveCart } from "@/server/cart";
import { getDataSource } from "@/server/db";
import { getSessionCustomerId } from "@/server/auth/session";
import { getPaymentProvider, type PaymentInitResult } from "@/server/payments";
import type { CheckoutInput } from "@/server/validation";

export type CreateOrderResult =
  | { ok: true; order: Order; payment: PaymentInitResult }
  | { ok: false; error: "empty_cart" | "out_of_stock" | "payment_init_failed" };

/**
 * Phase 1 + 2 of checkout.
 *
 * Totals are recomputed from the catalogue here — the browser's numbers are
 * never read. Stock is reserved before the order is written, and released again
 * if anything downstream fails, so a failed payment init cannot silently hold
 * inventory.
 */
export async function createOrder(input: CheckoutInput): Promise<CreateOrderResult> {
  const db = getDataSource();

  /* --- Idempotency: a double submit resolves to the first order ---------- */
  const existing = await db.findOrderByIdempotencyKey(input.idempotencyKey);
  if (existing) {
    const provider = getPaymentProvider(input.paymentMethod);
    return {
      ok: true,
      order: existing,
      payment: {
        outcome: provider.method === "card" ? "redirect" : "awaiting_transfer",
        intentId: existing.paymentIntentId,
      },
    };
  }

  /* --- Recompute the cart server-side ------------------------------------ */
  const cart = await resolveCart(input.locale);
  const purchasable = cart.lines.filter((line) => line.available && line.quantity > 0);
  if (!purchasable.length) return { ok: false, error: "empty_cart" };

  const totals = computeTotals(purchasable);

  /* --- Reserve stock before anything is persisted ------------------------ */
  const reservation = purchasable.map((line) => ({
    variantId: line.variantId,
    quantity: line.quantity,
  }));

  const reserved = await db.reserveStock(reservation);
  if (!reserved) return { ok: false, error: "out_of_stock" };

  const orderId = uid("ord");
  const now = new Date().toISOString();

  const items: OrderItem[] = purchasable.map((line) => ({
    id: uid("oit"),
    orderId,
    variantId: line.variantId,
    productId: line.productId,
    // Frozen at purchase time: the catalogue may be edited tomorrow, but this
    // is what the customer bought today.
    productName: line.name,
    sizeLabel: line.sizeLabel,
    colorName: line.colorName,
    sku: line.sku,
    image: line.image,
    unitPrice: line.unitPrice,
    quantity: line.quantity,
    lineTotal: line.lineTotal,
  }));

  const provider = getPaymentProvider(input.paymentMethod);

  const order: Order = {
    id: orderId,
    reference: generateOrderReference(),
    customerId: await getSessionCustomerId(),
    status: "pending",
    // Honest starting point for every provider: no money has moved yet.
    paymentStatus: "awaiting_payment",
    subtotal: totals.subtotal,
    shipping: totals.shipping,
    total: totals.total,
    currency: "TND",
    customerSnapshot: {
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      phone: input.phone,
      company: input.company || null,
    },
    shippingSnapshot: {
      street: input.street,
      city: input.city,
      postalCode: input.postalCode,
      country: input.country,
      notes: input.notes || null,
    },
    paymentProvider: provider.id,
    paymentIntentId: null,
    accessToken: randomBytes(24).toString("base64url"),
    locale: input.locale,
    items,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await db.createOrder(order);
    await db.recordIdempotencyKey(input.idempotencyKey, order.id);
  } catch (error) {
    await db.releaseStock(reservation); // never hold stock for an order that doesn't exist
    throw error;
  }

  /* --- Phase 2: payment initialisation ----------------------------------- */
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const returnUrl = `${siteUrl}/${input.locale}/commande/succes`;

  let payment: PaymentInitResult;
  try {
    payment = await provider.initialize(order, returnUrl);
  } catch {
    // The order stands, but it cannot be paid right now. Release the hold and
    // let the customer retry rather than stranding the inventory.
    await db.releaseStock(reservation);
    await db.updateOrder(order.id, { paymentStatus: "failed", status: "cancelled" });
    return { ok: false, error: "payment_init_failed" };
  }

  if (payment.intentId) {
    await db.updateOrder(order.id, { paymentIntentId: payment.intentId });
    order.paymentIntentId = payment.intentId;
  }

  // The cart has become an order; only clear it once that is durable.
  await clearCart();

  return { ok: true, order, payment };
}

/* ==========================================================================
   Phase 3 + 4 — confirmation
   ========================================================================== */

/**
 * Applies a verified provider outcome to an order.
 *
 * Called only from the webhook route, after signature verification. The
 * captured amount is checked against the stored total: a mismatch is treated as
 * a failure rather than quietly accepting an underpayment.
 */
export async function applyPaymentOutcome(
  orderId: string,
  outcome: { status: PaymentStatus; intentId?: string | null; amount?: number },
): Promise<Order | null> {
  const db = getDataSource();
  const order = await db.findOrderById(orderId);
  if (!order) return null;

  // Terminal states are not revisited — a late duplicate webhook is a no-op.
  if (order.paymentStatus === "paid" || order.paymentStatus === "refunded") {
    return order;
  }

  if (
    outcome.status === "paid" &&
    outcome.amount !== undefined &&
    outcome.amount !== order.total
  ) {
    return db.updateOrder(order.id, { paymentStatus: "failed" });
  }

  const nextStatus =
    outcome.status === "paid"
      ? "confirmed"
      : outcome.status === "failed" || outcome.status === "cancelled"
        ? "cancelled"
        : order.status;

  // A cancelled order gives its inventory back.
  if (
    (outcome.status === "failed" || outcome.status === "cancelled") &&
    order.status !== "cancelled"
  ) {
    await db.releaseStock(
      order.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
    );
  }

  return db.updateOrder(order.id, {
    paymentStatus: outcome.status,
    status: nextStatus,
    paymentIntentId: outcome.intentId ?? order.paymentIntentId,
  });
}

/* ==========================================================================
   Retrieval
   ========================================================================== */

/**
 * Fetches an order for display.
 *
 * Guests present the opaque `accessToken` issued at checkout; signed-in
 * customers are matched on ownership. Without one of the two, nothing is
 * returned — a reference alone is never enough, since references appear in
 * emails and are short enough to guess at scale.
 */
export async function getOrderForViewer(
  reference: string,
  token?: string,
): Promise<Order | null> {
  const db = getDataSource();
  const order = await db.findOrderByReference(reference);
  if (!order) return null;

  if (token && token === order.accessToken) return order;

  const customerId = await getSessionCustomerId();
  if (customerId && order.customerId === customerId) return order;

  return null;
}

export async function listCustomerOrders(): Promise<Order[]> {
  const customerId = await getSessionCustomerId();
  if (!customerId) return [];
  return getDataSource().listOrdersByCustomer(customerId);
}
