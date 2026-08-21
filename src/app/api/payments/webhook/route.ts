import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { applyPaymentOutcome } from "@/server/orders";
import { getPaymentProvider } from "@/server/payments";

/**
 * Payment provider webhook — phase 3 of the checkout pipeline.
 *
 * This is the ONLY route that can move an order to `paid`. The browser never
 * gets to assert a payment outcome: the success page merely displays whatever
 * state the order is already in, so a customer editing a return URL cannot mark
 * their own order as settled.
 *
 * Order of operations matters. The signature is verified against the *raw*
 * body before anything is parsed, because verifying a re-serialised object
 * checks a string the provider never signed.
 */

export const runtime = "nodejs";
// Never cached: each delivery is a distinct state transition.
export const dynamic = "force-dynamic";

/**
 * Stripe's `t=…,v1=…` scheme: HMAC-SHA256 over `timestamp.payload`.
 * Compared in constant time, with a replay window on the timestamp.
 */
function verifyStripeSignature(
  payload: string,
  header: string | null,
  secret: string,
  toleranceSeconds = 300,
): boolean {
  if (!header) return false;

  const parts = Object.fromEntries(
    header.split(",").map((part) => {
      const [key, ...rest] = part.split("=");
      return [key.trim(), rest.join("=")];
    }),
  );

  const timestamp = parts.t;
  const signature = parts.v1;
  if (!timestamp || !signature) return false;

  // Reject stale deliveries so a captured webhook can't be replayed later.
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > toleranceSeconds) return false;

  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${payload}`)
    .digest("hex");

  const a = Buffer.from(signature, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;

  return timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  // Without a configured secret there is no way to establish that a request
  // came from the provider, so nothing is accepted. Failing closed is the only
  // safe default for an endpoint that can mark money as received.
  if (!secret) {
    return NextResponse.json({ error: "webhook_not_configured" }, { status: 503 });
  }

  const raw = await request.text();

  if (!verifyStripeSignature(raw, request.headers.get("stripe-signature"), secret)) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }

  let event: unknown;
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  const orderId = (
    event as { data?: { object?: { metadata?: { order_id?: string } } } }
  ).data?.object?.metadata?.order_id;

  if (!orderId) {
    // Nothing to act on, but acknowledge: a 4xx would make the provider retry
    // an event we will never be able to process.
    return NextResponse.json({ received: true, ignored: "no_order_id" });
  }

  const confirmation = await getPaymentProvider("card").confirm(event);

  // `applyPaymentOutcome` is idempotent: terminal states are never revisited,
  // and the captured amount is checked against the stored total before any
  // order is marked paid.
  const order = await applyPaymentOutcome(orderId, {
    status:
      confirmation.status === "paid"
        ? "paid"
        : confirmation.status === "failed"
          ? "failed"
          : confirmation.status === "cancelled"
            ? "cancelled"
            : "processing",
    intentId: confirmation.intentId,
    amount: confirmation.amount,
  });

  if (!order) {
    return NextResponse.json({ received: true, ignored: "unknown_order" });
  }

  return NextResponse.json({ received: true, status: order.paymentStatus });
}
