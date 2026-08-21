"use server";

import { revalidatePath } from "next/cache";
import { createOrder } from "@/server/orders";
import { checkoutSchema, fieldErrors } from "@/server/validation";

export type CheckoutActionResult =
  | {
      ok: true;
      reference: string;
      token: string;
      /** Set when the provider needs the browser to leave for a hosted page. */
      redirectUrl?: string;
    }
  | { ok: false; errors: Record<string, string> };

/**
 * Checkout entry point.
 *
 * Validation, pricing, stock and idempotency all happen server-side in
 * `createOrder`; this wrapper only shapes errors for the form. The success
 * payload carries the order's access token so a guest can view their own
 * confirmation without an account — and only their own.
 */
export async function submitCheckoutAction(
  raw: unknown,
): Promise<CheckoutActionResult> {
  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, errors: fieldErrors(parsed.error) };
  }

  const result = await createOrder(parsed.data);

  if (!result.ok) {
    const message =
      result.error === "empty_cart"
        ? "empty_cart"
        : result.error === "out_of_stock"
          ? "out_of_stock"
          : "payment_init_failed";
    return { ok: false, errors: { _form: message } };
  }

  revalidatePath("/", "layout");

  return {
    ok: true,
    reference: result.order.reference,
    token: result.order.accessToken,
    redirectUrl:
      result.payment.outcome === "redirect" ? result.payment.redirectUrl : undefined,
  };
}
