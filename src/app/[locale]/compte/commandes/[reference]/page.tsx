import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { formatDate, formatPrice } from "@/lib/format";
import { getDictionary, pick, resolveLocale, t as fill } from "@/i18n";
import { getCurrentCustomer } from "@/server/auth/session";
import { getOrderForViewer } from "@/server/orders";
import { AccountShell } from "@/components/account/account-shell";
import { Button, ButtonArrow } from "@/components/ui/button";
import { Reveal } from "@/components/motion/reveal";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; reference: string }>;
}): Promise<Metadata> {
  const { locale: raw, reference } = await params;
  const dict = getDictionary(resolveLocale(raw));

  return {
    title: `${dict.account.orderDetail} ${reference} — DARI+`,
    robots: { index: false, follow: false },
  };
}

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ locale: string; reference: string }>;
}) {
  const { locale: rawLocale, reference } = await params;
  const locale = resolveLocale(rawLocale);
  const dict = getDictionary(locale);

  const customer = await getCurrentCustomer();
  if (!customer) redirect(`/${locale}/compte/connexion`);

  // No token here: this route is for the owner. `getOrderForViewer` matches on
  // the session's customer id, so another customer's reference returns null.
  const order = await getOrderForViewer(reference);
  if (!order) notFound();

  return (
    <AccountShell customer={customer}>
      <div className="mb-10">
        <Button asChild variant="link" size="inline">
          <Link href={`/${locale}/compte/commandes`}>
            <span className="inline-block rtl:-scale-x-100">←</span>
            {dict.account.orders}
          </Link>
        </Button>
      </div>

      <header className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-8">
        <div>
          <p className="label-meta text-mist">{dict.common.reference}</p>
          <h2 className="numeral font-display mt-2 text-title text-ink">{order.reference}</h2>
          <p className="numeral mt-2 text-[0.875rem] text-mist">
            {fill(dict.account.orderPlaced, { date: formatDate(order.createdAt, locale) })}
          </p>
        </div>

        <div className="flex flex-col items-start gap-1 sm:items-end">
          <span className="label-meta text-ink">{dict.orderStatus[order.status]}</span>
          <span className="text-[0.8125rem] text-stone">
            {dict.paymentStatus[order.paymentStatus]}
          </span>
        </div>
      </header>

      <div className="mt-12 grid gap-14 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
        {/* --- Items ------------------------------------------------------ */}
        <section>
          <h3 className="label-eyebrow mb-6 text-mist">{dict.account.orderItems}</h3>

          <ul className="border-t border-line">
            {order.items.map((item, i) => (
              <Reveal
                as="li"
                key={item.id}
                index={i}
                className="flex items-center gap-5 border-b border-line py-5"
              >
                <div className="relative aspect-4/5 w-20 shrink-0 overflow-hidden bg-canvas">
                  <Image src={item.image} alt="" fill sizes="80px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[1rem] text-ink">{pick(item.productName, locale)}</p>
                  <p className="numeral mt-1 text-[0.8125rem] text-mist">
                    {pick(item.colorName, locale)} · {pick(item.sizeLabel, locale)}
                  </p>
                  <p className="numeral mt-0.5 text-[0.75rem] text-mist">{item.sku}</p>
                </div>
                <p className="numeral text-[0.8125rem] text-mist">× {item.quantity}</p>
                <p className="numeral w-28 text-end text-[0.9375rem] text-ink">
                  {formatPrice(item.lineTotal, locale)}
                </p>
              </Reveal>
            ))}
          </ul>
        </section>

        {/* --- Totals + address ------------------------------------------- */}
        <aside>
          <div className="border border-line bg-shell p-8">
            <h3 className="label-eyebrow text-mist">{dict.checkout.summary}</h3>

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
            </dl>

            <div className="mt-6 flex items-baseline justify-between border-t border-line pt-5">
              <span className="label-meta text-ink">{dict.account.orderTotal}</span>
              <span className="numeral font-display text-2xl text-ink">
                {formatPrice(order.total, locale)}
              </span>
            </div>
          </div>

          <div className="mt-6 border border-line p-8">
            <h3 className="label-eyebrow text-mist">{dict.account.orderShippingTo}</h3>
            <address className="mt-5 flex flex-col gap-1 text-[0.9375rem] not-italic leading-relaxed text-stone">
              <span className="text-ink">
                {order.customerSnapshot.firstName} {order.customerSnapshot.lastName}
              </span>
              <span>{order.shippingSnapshot.street}</span>
              <span className="numeral">
                {order.shippingSnapshot.postalCode} {order.shippingSnapshot.city}
              </span>
              <span>{order.shippingSnapshot.country}</span>
              <span className="numeral mt-2 text-mist">{order.customerSnapshot.phone}</span>
            </address>
          </div>

          <Button asChild className="mt-8 w-full">
            <Link href={`/${locale}/produits`}>
              {dict.success.cta}
              <ButtonArrow />
            </Link>
          </Button>
        </aside>
      </div>
    </AccountShell>
  );
}
