import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { formatDate, formatPrice } from "@/lib/format";
import { getDictionary, pick, resolveLocale } from "@/i18n";
import { getOrderForViewer } from "@/server/orders";
import { Button, ButtonArrow } from "@/components/ui/button";
import { Reveal } from "@/components/motion/reveal";
import { SuccessMark } from "@/components/checkout/success-mark";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);

  return {
    title: `${dict.success.title} — DARI+`,
    description: dict.success.body,
    // An order confirmation carries customer data; keep it out of every index.
    robots: { index: false, follow: false },
  };
}

export default async function SuccessPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);
  const sp = await searchParams;

  const reference = typeof sp.ref === "string" ? sp.ref : undefined;
  const token = typeof sp.token === "string" ? sp.token : undefined;

  // Requires the access token issued at checkout, or an owning session. A bare
  // reference is never enough to open someone else's confirmation.
  const order = reference ? await getOrderForViewer(reference, token) : null;

  if (!order) {
    return (
      <div className="shell-gutter flex flex-col items-center pt-40 pb-32 text-center lg:pt-52">
        <h1 className="font-display text-title text-ink">{dict.errors.orderNotFound}</h1>
        <p className="prose-editorial mt-4 text-center">{dict.errors.genericBody}</p>
        <Button asChild className="mt-10">
          <Link href={`/${locale}/produits`}>
            {dict.success.cta}
            <ButtonArrow />
          </Link>
        </Button>
      </div>
    );
  }

  const awaiting = order.paymentStatus === "awaiting_payment";

  const steps = [dict.success.nextStep1, dict.success.nextStep2, dict.success.nextStep3];

  return (
    <div className="shell-gutter pt-32 pb-[clamp(5rem,12vw,10rem)] lg:pt-44">
      <div className="mx-auto max-w-4xl">
        {/* --- Confirmation ------------------------------------------------ */}
        <header className="flex flex-col items-center text-center">
          <SuccessMark />

          <h1 className="font-display mt-10 text-display text-ink">{dict.success.title}</h1>
          <p className="prose-editorial mt-4 text-center">{dict.success.body}</p>

          <div className="mt-10 border border-line bg-canvas/50 px-10 py-7">
            <p className="label-meta text-mist">{dict.success.reference}</p>
            <p className="numeral mt-2 font-display text-4xl text-ink">{order.reference}</p>
            <p className="mt-3 text-[0.8125rem] text-mist">{dict.success.trackHint}</p>
          </div>

          {awaiting ? (
            <div className="mt-8 max-w-xl border-s-2 border-brass bg-canvas/40 px-6 py-5 text-start">
              <p className="label-meta text-brass">{dict.success.paymentPending}</p>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-stone">
                {dict.success.paymentPendingBody}
              </p>
            </div>
          ) : null}
        </header>

        {/* --- Order summary ---------------------------------------------- */}
        <section className="mt-16 lg:mt-24">
          <Reveal>
            <h2 className="label-eyebrow text-brass">{dict.success.summary}</h2>
          </Reveal>

          <ul className="mt-6 border-t border-line">
            {order.items.map((item, i) => (
              <Reveal
                as="li"
                key={item.id}
                index={i}
                className="flex items-center gap-5 border-b border-line py-5"
              >
                <div className="relative aspect-4/5 w-16 shrink-0 overflow-hidden bg-canvas">
                  <Image src={item.image} alt="" fill sizes="64px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[1rem] text-ink">{pick(item.productName, locale)}</p>
                  <p className="numeral mt-1 text-[0.8125rem] text-mist">
                    {pick(item.colorName, locale)} · {pick(item.sizeLabel, locale)} ·{" "}
                    {item.sku}
                  </p>
                </div>
                <p className="numeral text-[0.8125rem] text-mist">× {item.quantity}</p>
                <p className="numeral w-28 text-end text-[0.9375rem] text-ink">
                  {formatPrice(item.lineTotal, locale)}
                </p>
              </Reveal>
            ))}
          </ul>

          <dl className="mt-6 flex flex-col gap-3">
            <div className="flex items-baseline justify-between">
              <dt className="text-[0.9375rem] text-stone">{dict.cart.subtotal}</dt>
              <dd className="numeral text-[0.9375rem] text-ink">
                {formatPrice(order.subtotal, locale)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between">
              <dt className="text-[0.9375rem] text-stone">{dict.cart.shipping}</dt>
              <dd className="numeral text-[0.9375rem] text-ink">
                {order.shipping === 0
                  ? dict.cart.shippingFree
                  : formatPrice(order.shipping, locale)}
              </dd>
            </div>
            <div className="mt-3 flex items-baseline justify-between border-t border-line pt-5">
              <dt className="label-meta text-ink">{dict.cart.total}</dt>
              <dd className="numeral font-display text-3xl text-ink">
                {formatPrice(order.total, locale)}
              </dd>
            </div>
          </dl>
        </section>

        {/* --- Delivery + next steps --------------------------------------- */}
        <section className="mt-16 grid gap-12 border-t border-line pt-14 sm:grid-cols-2 lg:mt-24">
          <Reveal>
            <h2 className="label-eyebrow text-brass">{dict.success.deliveryTitle}</h2>
            <address className="mt-5 flex flex-col gap-1 text-[0.9375rem] not-italic leading-relaxed text-stone">
              <span className="text-ink">
                {order.customerSnapshot.firstName} {order.customerSnapshot.lastName}
              </span>
              <span>{order.shippingSnapshot.street}</span>
              <span className="numeral">
                {order.shippingSnapshot.postalCode} {order.shippingSnapshot.city}
              </span>
              <span>{order.shippingSnapshot.country}</span>
            </address>
            <p className="mt-5 text-[0.875rem] leading-relaxed text-mist">
              {dict.success.deliveryBody}
            </p>
            <p className="numeral mt-3 text-[0.8125rem] text-mist">
              {formatDate(order.createdAt, locale)}
            </p>
          </Reveal>

          <Reveal delay={120}>
            <h2 className="label-eyebrow text-brass">{dict.success.nextTitle}</h2>
            <ol className="mt-5 flex flex-col gap-4">
              {steps.map((step, i) => (
                <li key={step} className="flex gap-4">
                  <span className="numeral flex size-6 shrink-0 items-center justify-center rounded-full border border-line-strong text-[0.6875rem] text-stone">
                    {i + 1}
                  </span>
                  <span className="pt-0.5 text-[0.9375rem] leading-relaxed text-stone">
                    {step}
                  </span>
                </li>
              ))}
            </ol>
          </Reveal>
        </section>

        <div className="mt-16 flex flex-wrap items-center justify-center gap-4">
          <Button asChild size="lg">
            <Link href={`/${locale}/produits`}>
              {dict.success.cta}
              <ButtonArrow />
            </Link>
          </Button>
          <Button asChild variant="link" size="inline">
            <Link href={`/${locale}/compte/commandes`}>{dict.account.orders}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
