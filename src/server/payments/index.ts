import type { Order } from "@/lib/types";

/**
 * Payment architecture.
 *
 * The four phases are deliberately separate:
 *
 *   1. Order creation      — stock reserved, order persisted, totals frozen
 *   2. Payment init        — provider asked for an intent / redirect
 *   3. Payment confirmation— provider tells us the outcome (webhook or return)
 *   4. Order confirmation  — order status advances, customer is notified
 *
 * No provider here ever marks an order paid on its own say-so. The offline
 * provider leaves the order in `awaiting_payment` — which is the truth: the
 * money has not arrived. Only a verified provider callback moves an order to
 * `paid`, and `confirmPayment` is where that verification happens.
 */

export type PaymentMethod = "offline" | "card";

export interface PaymentInitResult {
  /** What the checkout UI should do next. */
  outcome: "redirect" | "awaiting_transfer";
  /** Present when `outcome === "redirect"`. */
  redirectUrl?: string;
  /** Provider-side identifier, stored on the order for reconciliation. */
  intentId: string | null;
}

export interface PaymentConfirmation {
  status: "paid" | "failed" | "cancelled" | "pending";
  intentId: string | null;
  /** Amount the provider actually captured, millimes — checked against the order. */
  amount?: number;
}

export interface PaymentProvider {
  readonly id: string;
  readonly method: PaymentMethod;
  /** Phase 2. Called after the order row exists, never before. */
  initialize(order: Order, returnUrl: string): Promise<PaymentInitResult>;
  /** Phase 3. `payload` is the raw provider callback. */
  confirm(payload: unknown, signature?: string): Promise<PaymentConfirmation>;
}

/* ==========================================================================
   Offline / bank transfer — the default
   ========================================================================== */

const offlineProvider: PaymentProvider = {
  id: "offline",
  method: "offline",

  async initialize(order) {
    // Nothing to call out to. The order stands as an unpaid, valid commitment
    // and the customer receives transfer instructions.
    return { outcome: "awaiting_transfer", intentId: `offline_${order.reference}` };
  },

  async confirm() {
    // A bank transfer is reconciled by a human in the back office. There is no
    // automated path from here to "paid", and pretending otherwise would be a
    // lie told to the customer.
    return { status: "pending", intentId: null };
  },
};

/* ==========================================================================
   Stripe — real integration, activated by configuration
   ========================================================================== */

/**
 * Talks to Stripe's REST API directly (no SDK dependency). Requires
 * STRIPE_SECRET_KEY; webhook confirmation additionally requires
 * STRIPE_WEBHOOK_SECRET.
 *
 * Not exercised in this build — no Stripe credentials were available — so treat
 * the first live transaction as the integration test. The shape follows Stripe's
 * documented Checkout Session API.
 */
function createStripeProvider(secretKey: string): PaymentProvider {
  return {
    id: "stripe",
    method: "card",

    async initialize(order, returnUrl) {
      const body = new URLSearchParams({
        mode: "payment",
        // Stripe takes the minor unit; TND's is the millime, which is what we store.
        "line_items[0][price_data][currency]": "tnd",
        "line_items[0][price_data][product_data][name]": `Commande ${order.reference}`,
        "line_items[0][price_data][unit_amount]": String(order.total),
        "line_items[0][quantity]": "1",
        success_url: `${returnUrl}?status=success&ref=${order.reference}`,
        cancel_url: `${returnUrl}?status=cancelled&ref=${order.reference}`,
        client_reference_id: order.reference,
        "metadata[order_id]": order.id,
        "metadata[order_reference]": order.reference,
      });

      const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
          // Stripe dedupes on this, so a retried submit reuses the session.
          "Idempotency-Key": `order_${order.id}`,
        },
        body,
      });

      if (!response.ok) {
        throw new Error(`stripe: session creation failed (${response.status})`);
      }

      const session = (await response.json()) as { id: string; url: string };
      return { outcome: "redirect", redirectUrl: session.url, intentId: session.id };
    },

    async confirm(payload) {
      // Signature verification happens in the webhook route before this is
      // called — see src/app/api/payments/webhook/route.ts.
      const event = payload as {
        type?: string;
        data?: { object?: { id?: string; amount_total?: number; payment_status?: string } };
      };
      const session = event.data?.object;

      if (event.type === "checkout.session.completed" && session?.payment_status === "paid") {
        return {
          status: "paid",
          intentId: session.id ?? null,
          amount: session.amount_total,
        };
      }
      if (event.type === "checkout.session.expired") {
        return { status: "cancelled", intentId: session?.id ?? null };
      }
      if (event.type === "checkout.session.async_payment_failed") {
        return { status: "failed", intentId: session?.id ?? null };
      }

      return { status: "pending", intentId: session?.id ?? null };
    },
  };
}

/* ==========================================================================
   Resolution
   ========================================================================== */

export function getPaymentProvider(method: PaymentMethod = "offline"): PaymentProvider {
  const configured = (process.env.PAYMENT_PROVIDER ?? "offline").toLowerCase();
  const stripeKey = process.env.STRIPE_SECRET_KEY;

  if (method === "card" && configured === "stripe" && stripeKey) {
    return createStripeProvider(stripeKey);
  }

  // Card requested but not configured: fall back to the honest path rather than
  // presenting a card form that cannot take money.
  return offlineProvider;
}

/** Whether the card option should be offered in the checkout UI at all. */
export function cardPaymentAvailable(): boolean {
  return (
    (process.env.PAYMENT_PROVIDER ?? "offline").toLowerCase() === "stripe" &&
    Boolean(process.env.STRIPE_SECRET_KEY)
  );
}
