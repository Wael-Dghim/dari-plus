import type { Metadata } from "next";
import { Suspense } from "react";
import { getDictionary, ogLocale, resolveLocale } from "@/i18n";
import { getCategories, getColors, getMaterials, queryCatalog } from "@/server/catalog";
import { QuoteWizard } from "@/components/quote/quote-wizard";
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
    title: dict.meta.quoteTitle,
    description: dict.meta.quoteDescription,
    alternates: {
      canonical: `/${locale}/demande-devis`,
      languages: {
        "fr-TN": "/fr/demande-devis",
        "ar-TN": "/ar/demande-devis",
      },
    },
    openGraph: {
      type: "website",
      title: dict.meta.quoteTitle,
      description: dict.meta.quoteDescription,
      locale: ogLocale(locale),
    },
  };
}

export default async function QuotePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);
  const sp = await searchParams;

  const preselected = typeof sp.produit === "string" ? sp.produit : undefined;

  const [{ products }, categories, colors, materials] = await Promise.all([
    queryCatalog({}),
    getCategories(),
    getColors(),
    getMaterials(),
  ]);

  return (
    <div className="shell-gutter pt-32 pb-[clamp(5rem,12vw,10rem)] lg:pt-44">
      <header className="mb-14 lg:mb-20">
        <Reveal className="flex items-center gap-4">
          <span className="label-eyebrow text-brass">{dict.quote.eyebrow}</span>
          <Reveal variant="rule" delay={140} as="span" className="block h-px w-14 bg-line-strong" />
        </Reveal>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:gap-20">
          <SplitHeadline
            as="h1"
            text={dict.quote.title}
            delay={100}
            step={60}
            className="font-display text-display text-ink"
          />
          <Reveal delay={220}>
            <p className="prose-editorial">{dict.quote.intro}</p>
          </Reveal>
        </div>
      </header>

      <Suspense fallback={<div className="h-96" />}>
        <QuoteWizard
          products={products}
          categories={categories}
          colors={colors}
          materials={materials}
          preselectedProductSlug={preselected}
        />
      </Suspense>
    </div>
  );
}
