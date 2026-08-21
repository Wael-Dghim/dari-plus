import type { Metadata } from "next";
import Link from "next/link";
import { getDictionary, resolveLocale } from "@/i18n";
import { resolveCart } from "@/server/cart";
import { getCurrentCustomer } from "@/server/auth/session";
import { cardPaymentAvailable } from "@/server/payments";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { Button, ButtonArrow } from "@/components/ui/button";
import { Reveal } from "@/components/motion/reveal";
import { SplitHeadline } from "@/components/motion/split-headline";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);

  return {
    title: dict.meta.checkoutTitle,
    description: dict.checkout.guestNote,
    robots: { index: false, follow: false },
    alternates: { canonical: `/${locale}/commande` },
  };
}

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);

  const [cart, customer] = await Promise.all([resolveCart(locale), getCurrentCustomer()]);
  const purchasable = cart.lines.filter((line) => line.available && line.quantity > 0);

  return (
    <div className="shell-gutter pt-32 pb-[clamp(5rem,12vw,10rem)] lg:pt-44">
      <header className="mb-12 lg:mb-16">
        <Reveal className="flex items-center gap-4">
          <span className="label-eyebrow text-brass">{dict.checkout.eyebrow}</span>
          <Reveal variant="rule" delay={140} as="span" className="block h-px w-14 bg-line-strong" />
        </Reveal>
        <SplitHeadline
          as="h1"
          text={dict.checkout.title}
          delay={100}
          step={60}
          className="font-display mt-6 text-display text-ink"
        />
      </header>

      {purchasable.length ? (
        <CheckoutForm
          cart={{ ...cart, lines: purchasable }}
          customer={customer}
          cardAvailable={cardPaymentAvailable()}
        />
      ) : (
        <div className="flex flex-col items-center py-20 text-center lg:py-32">
          <h2 className="font-display text-title text-ink">{dict.checkout.emptyTitle}</h2>
          <p className="prose-editorial mt-4 text-center">{dict.checkout.emptyBody}</p>
          <Button asChild className="mt-10">
            <Link href={`/${locale}/produits`}>
              {dict.cart.emptyCta}
              <ButtonArrow />
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
