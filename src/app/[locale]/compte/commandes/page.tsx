import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { formatDate, formatPrice } from "@/lib/format";
import { getDictionary, pick, resolveLocale } from "@/i18n";
import { getCurrentCustomer } from "@/server/auth/session";
import { listCustomerOrders } from "@/server/orders";
import { AccountShell } from "@/components/account/account-shell";
import { Button, ButtonArrow } from "@/components/ui/button";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);

  return {
    title: `${dict.account.ordersTitle} — DARI+`,
    description: dict.account.ordersEmptyBody,
    robots: { index: false, follow: false },
  };
}

export default async function OrdersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);

  const customer = await getCurrentCustomer();
  if (!customer) redirect(`/${locale}/compte/connexion`);

  // Scoped to the session's own customer id inside the service — a URL cannot
  // widen this query.
  const orders = await listCustomerOrders();

  return (
    <AccountShell customer={customer}>
      <h2 className="label-eyebrow mb-8 text-mist">{dict.account.ordersTitle}</h2>

      {orders.length ? (
        <ul className="border-t border-line">
          {orders.map((order, i) => (
            <Reveal
              as="li"
              key={order.id}
              index={i}
              className="border-b border-line"
            >
              <Link
                href={`/${locale}/compte/commandes/${order.reference}`}
                className="group/order flex flex-wrap items-center gap-6 py-7 transition-opacity hover:opacity-80"
              >
                {/* Thumbnail stack — the order recognised by its pieces. */}
                <div className="flex -space-x-3 rtl:space-x-reverse">
                  {order.items.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="relative size-16 shrink-0 overflow-hidden border border-paper bg-canvas"
                    >
                      <Image src={item.image} alt="" fill sizes="64px" className="object-cover" />
                    </div>
                  ))}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="numeral font-display text-xl text-ink">{order.reference}</p>
                  <p className="numeral mt-1 text-[0.8125rem] text-mist">
                    {formatDate(order.createdAt, locale)} ·{" "}
                    {order.items.map((i2) => pick(i2.productName, locale)).join(", ")}
                  </p>
                </div>

                <StatusTag
                  label={dict.orderStatus[order.status]}
                  paymentLabel={dict.paymentStatus[order.paymentStatus]}
                  paid={order.paymentStatus === "paid"}
                />

                <p className="numeral w-32 text-end font-display text-xl text-ink">
                  {formatPrice(order.total, locale)}
                </p>

                <span
                  aria-hidden="true"
                  className="text-mist transition-transform duration-300 group-hover/order:translate-x-1 rtl:group-hover/order:-translate-x-1"
                >
                  <span className="inline-block rtl:-scale-x-100">→</span>
                </span>
              </Link>
            </Reveal>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center border border-line py-20 text-center">
          <p className="font-display text-heading text-ink">{dict.account.ordersEmpty}</p>
          <p className="prose-editorial mt-3 text-center">{dict.account.ordersEmptyBody}</p>
          <Button asChild className="mt-8">
            <Link href={`/${locale}/produits`}>
              {dict.account.ordersEmptyCta}
              <ButtonArrow />
            </Link>
          </Button>
        </div>
      )}
    </AccountShell>
  );
}

function StatusTag({
  label,
  paymentLabel,
  paid,
}: {
  label: string;
  paymentLabel: string;
  paid: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="label-meta text-ink">{label}</span>
      <span className={cn("text-[0.75rem]", paid ? "text-sage" : "text-clay")}>
        {paymentLabel}
      </span>
    </div>
  );
}
