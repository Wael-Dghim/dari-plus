import type { Metadata } from "next";
import { getDictionary, resolveLocale } from "@/i18n";
import { resolveCart } from "@/server/cart";
import { CartPage } from "@/components/cart/cart-page";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);

  return {
    title: dict.meta.cartTitle,
    description: dict.cart.emptyBody,
    // A cart is per-visitor and has no business in an index.
    robots: { index: false, follow: true },
    alternates: { canonical: `/${locale}/panier` },
  };
}

export default async function Panier({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = resolveLocale((await params).locale);
  const cart = await resolveCart(locale);

  return <CartPage initialCart={cart} />;
}
