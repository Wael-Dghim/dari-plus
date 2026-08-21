import { cookies } from "next/headers";
import type { Cart, CartLine, CartLineInput, CartTotals, Locale } from "@/lib/types";
import { resolveVariants } from "@/server/catalog";
import { getDataSource } from "@/server/db";
import { getSessionCustomerId } from "@/server/auth/session";
import { sign, unsign } from "@/server/signing";

const CART_COOKIE = "dari_cart";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 60; // 60 days
const MAX_LINES = 40;
const MAX_QTY_PER_LINE = 20;

/** Millimes. Shipping is flat within Tunisia, waived above the threshold. */
export const SHIPPING_FLAT = 45_000;
export const FREE_SHIPPING_THRESHOLD = 2_000_000;

/* ==========================================================================
   Storage
   ========================================================================== */

function sanitise(lines: unknown): CartLineInput[] {
  if (!Array.isArray(lines)) return [];

  const out: CartLineInput[] = [];
  const seen = new Set<string>();

  for (const raw of lines) {
    if (!raw || typeof raw !== "object") continue;
    const { variantId, quantity } = raw as Record<string, unknown>;
    if (typeof variantId !== "string" || !variantId) continue;
    if (seen.has(variantId)) continue;

    const qty = Math.floor(Number(quantity));
    if (!Number.isFinite(qty) || qty < 1) continue;

    seen.add(variantId);
    out.push({ variantId, quantity: Math.min(qty, MAX_QTY_PER_LINE) });
    if (out.length >= MAX_LINES) break;
  }

  return out;
}

async function readCookieLines(): Promise<CartLineInput[]> {
  const store = await cookies();
  return sanitise(unsign<CartLineInput[]>(store.get(CART_COOKIE)?.value));
}

async function writeCookieLines(lines: CartLineInput[]): Promise<void> {
  const store = await cookies();

  if (!lines.length) {
    store.delete(CART_COOKIE);
    return;
  }

  store.set(CART_COOKIE, sign(lines), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

/**
 * The customer's current lines. A signed-in customer's cart lives server-side so
 * it follows them across devices; the cookie is still written so the transition
 * to signing out is seamless.
 */
export async function readCartLines(): Promise<CartLineInput[]> {
  const customerId = await getSessionCustomerId();
  if (!customerId) return readCookieLines();

  const stored = await getDataSource().getStoredCart(customerId);
  return sanitise(stored);
}

export async function writeCartLines(lines: CartLineInput[]): Promise<void> {
  const clean = sanitise(lines);
  await writeCookieLines(clean);

  const customerId = await getSessionCustomerId();
  if (customerId) {
    await getDataSource().saveStoredCart(customerId, clean);
  }
}

/**
 * Called right after a successful sign-in. Quantities are summed rather than
 * overwritten — the guest picked those items deliberately, and silently
 * dropping either side is the one outcome nobody wants.
 */
export async function mergeGuestCartIntoAccount(customerId: string): Promise<void> {
  const db = getDataSource();
  const guest = await readCookieLines();
  const stored = sanitise(await db.getStoredCart(customerId));

  const merged = new Map<string, number>();
  for (const line of stored) merged.set(line.variantId, line.quantity);
  for (const line of guest) {
    merged.set(
      line.variantId,
      Math.min((merged.get(line.variantId) ?? 0) + line.quantity, MAX_QTY_PER_LINE),
    );
  }

  const lines = [...merged.entries()]
    .slice(0, MAX_LINES)
    .map(([variantId, quantity]) => ({ variantId, quantity }));

  await db.saveStoredCart(customerId, lines);
  await writeCookieLines(lines);
}

/* ==========================================================================
   Resolution — the only place a cart price is ever produced
   ========================================================================== */

export function computeTotals(lines: CartLine[]): CartTotals {
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const shipping =
    subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT;

  return {
    subtotal,
    shipping,
    total: subtotal + shipping,
    itemCount,
    currency: "TND",
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
  };
}

/**
 * Turns stored intent into a priced cart.
 *
 * Nothing the client sent is trusted beyond `variantId` and `quantity`: prices,
 * names, images and availability all come from the catalogue on every read, and
 * quantities are capped to real stock. A variant that no longer resolves is
 * dropped and reported in `removed`.
 */
export async function resolveCart(locale: Locale = "fr"): Promise<Cart> {
  const stored = await readCartLines();
  if (!stored.length) {
    return { lines: [], totals: computeTotals([]), removed: [] };
  }

  const resolved = await resolveVariants(stored.map((l) => l.variantId));
  const lines: CartLine[] = [];
  const removed: string[] = [];

  for (const input of stored) {
    const match = resolved.get(input.variantId);
    if (!match) {
      removed.push(input.variantId);
      continue;
    }

    const { variant, product, category, size, color, image } = match;

    // Cap to stock rather than rejecting: the customer keeps what they can have.
    const cap = variant.available ? Math.max(variant.stock, 0) : 0;
    const quantity = Math.min(input.quantity, cap);

    if (quantity < 1) {
      lines.push({
        variantId: variant.id,
        quantity: 0,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        categoryName: category.name,
        sizeLabel: size.label,
        colorName: color.name,
        colorHex: color.hex,
        sku: variant.sku,
        image,
        unitPrice: variant.price,
        lineTotal: 0,
        available: false,
        stockLimited: 0,
      });
      continue;
    }

    lines.push({
      variantId: variant.id,
      quantity,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      categoryName: category.name,
      sizeLabel: size.label,
      colorName: color.name,
      colorHex: color.hex,
      sku: variant.sku,
      image,
      unitPrice: variant.price,
      lineTotal: variant.price * quantity,
      available: true,
      stockLimited: quantity < input.quantity ? quantity : null,
    });
  }

  // Persist the corrections so the next read is already consistent.
  const corrected = lines
    .filter((l) => l.quantity > 0)
    .map((l) => ({ variantId: l.variantId, quantity: l.quantity }));

  const changed =
    removed.length > 0 ||
    corrected.length !== stored.length ||
    corrected.some((l, i) => stored[i]?.quantity !== l.quantity);

  if (changed) await writeCartLines(corrected);

  void locale; // labels are localised at render time from the Localized fields
  return { lines, totals: computeTotals(lines), removed };
}

/* ==========================================================================
   Mutations
   ========================================================================== */

export async function addLine(variantId: string, quantity = 1): Promise<void> {
  const lines = await readCartLines();
  const existing = lines.find((l) => l.variantId === variantId);

  if (existing) {
    existing.quantity = Math.min(existing.quantity + quantity, MAX_QTY_PER_LINE);
  } else {
    lines.push({ variantId, quantity: Math.min(quantity, MAX_QTY_PER_LINE) });
  }

  await writeCartLines(lines);
}

export async function setLineQuantity(
  variantId: string,
  quantity: number,
): Promise<void> {
  const lines = await readCartLines();

  if (quantity < 1) {
    await writeCartLines(lines.filter((l) => l.variantId !== variantId));
    return;
  }

  const existing = lines.find((l) => l.variantId === variantId);
  if (existing) existing.quantity = Math.min(quantity, MAX_QTY_PER_LINE);
  else lines.push({ variantId, quantity: Math.min(quantity, MAX_QTY_PER_LINE) });

  await writeCartLines(lines);
}

export async function removeLine(variantId: string): Promise<void> {
  const lines = await readCartLines();
  await writeCartLines(lines.filter((l) => l.variantId !== variantId));
}

export async function clearCart(): Promise<void> {
  await writeCartLines([]);
}
