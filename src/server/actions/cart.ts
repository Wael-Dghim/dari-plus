"use server";

import { revalidatePath } from "next/cache";
import type { Cart, Locale } from "@/lib/types";
import {
  addLine,
  clearCart as clearCartLines,
  removeLine,
  resolveCart,
  setLineQuantity,
} from "@/server/cart";
import { cartMutationSchema } from "@/server/validation";

export interface CartActionResult {
  ok: boolean;
  cart: Cart;
  error?: "invalid" | "unavailable";
}

/**
 * Every mutation returns the freshly resolved cart, so the client never has to
 * guess what the server decided — including quantity caps applied against stock.
 */
async function respond(locale: Locale, error?: CartActionResult["error"]) {
  const cart = await resolveCart(locale);
  // The header's cart count is rendered on the server; keep it in step.
  revalidatePath("/", "layout");
  return { ok: !error, cart, error };
}

export async function addToCartAction(
  variantId: string,
  quantity: number,
  locale: Locale = "fr",
): Promise<CartActionResult> {
  const parsed = cartMutationSchema.safeParse({ variantId, quantity });
  if (!parsed.success || parsed.data.quantity < 1) {
    return respond(locale, "invalid");
  }

  await addLine(parsed.data.variantId, parsed.data.quantity);

  // Confirm the line actually landed — resolveCart drops variants that no
  // longer exist or are out of stock.
  const cart = await resolveCart(locale);
  const line = cart.lines.find((l) => l.variantId === parsed.data.variantId);
  if (!line || !line.available) return respond(locale, "unavailable");

  revalidatePath("/", "layout");
  return { ok: true, cart };
}

export async function setQuantityAction(
  variantId: string,
  quantity: number,
  locale: Locale = "fr",
): Promise<CartActionResult> {
  const parsed = cartMutationSchema.safeParse({ variantId, quantity });
  if (!parsed.success) return respond(locale, "invalid");

  await setLineQuantity(parsed.data.variantId, parsed.data.quantity);
  return respond(locale);
}

export async function removeFromCartAction(
  variantId: string,
  locale: Locale = "fr",
): Promise<CartActionResult> {
  const parsed = cartMutationSchema.safeParse({ variantId, quantity: 0 });
  if (!parsed.success) return respond(locale, "invalid");

  await removeLine(parsed.data.variantId);
  return respond(locale);
}

export async function clearCartAction(locale: Locale = "fr"): Promise<CartActionResult> {
  await clearCartLines();
  return respond(locale);
}

/** Read-only refresh, used when the drawer opens. */
export async function getCartAction(locale: Locale = "fr"): Promise<Cart> {
  return resolveCart(locale);
}
