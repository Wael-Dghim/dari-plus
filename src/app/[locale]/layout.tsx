import { notFound } from "next/navigation";
import type { Locale } from "@/lib/types";
import { LOCALES, isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { getCategories } from "@/server/catalog";
import { resolveCart } from "@/server/cart";
import { getCurrentCustomer } from "@/server/auth/session";
import { LocaleProvider } from "@/components/providers/locale-provider";
import { CartProvider } from "@/components/providers/cart-provider";
import { Header, type HeaderCategory } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { CartDrawer } from "@/components/cart/cart-drawer";

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

/**
 * Rendered per request.
 *
 * The shell shows a live cart count and a signed-in state, both read from the
 * request's cookies, so prerendering it would serve every visitor the first
 * one's header. Product and catalogue *data* is still cached — `getCatalog()`
 * is deduped per request and cached in the datasource — so the cost here is
 * rendering, not a database round trip per page view.
 */
export const dynamic = "force-dynamic";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;

  const dict = getDictionary(locale);

  // Fetched once here and shared by the header, mobile nav and footer — the
  // navigation is generated from catalogue data, never a hardcoded list.
  const [categories, cart, customer] = await Promise.all([
    getCategories(),
    resolveCart(locale),
    getCurrentCustomer(),
  ]);

  const headerCategories: HeaderCategory[] = categories.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    tagline: c.tagline,
    group: c.group,
    image: c.image,
  }));

  return (
    <LocaleProvider locale={locale} dict={dict}>
      <CartProvider initialCart={cart} locale={locale}>
        <Header categories={headerCategories} signedIn={Boolean(customer)} />

        <main id="main" className="flex-1">
          {children}
        </main>

        <Footer
          categories={categories.map((c) => ({ id: c.id, slug: c.slug, name: c.name }))}
        />

        <CartDrawer />
      </CartProvider>
    </LocaleProvider>
  );
}
