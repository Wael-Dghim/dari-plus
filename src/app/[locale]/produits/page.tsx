import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import type { CatalogQuery, SortKey } from "@/lib/types";
import { getDictionary, ogLocale, resolveLocale } from "@/i18n";
import { queryCatalog } from "@/server/catalog";
import { CatalogControls } from "@/components/catalog/catalog-controls";
import { ProductCard } from "@/components/catalog/product-card";
import { ProductGridSkeleton } from "@/components/ui/skeleton";
import { Reveal } from "@/components/motion/reveal";
import { SplitHeadline } from "@/components/motion/split-headline";
import { Button, ButtonArrow } from "@/components/ui/button";

type SearchParams = Record<string, string | string[] | undefined>;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);

  return {
    title: dict.meta.catalogTitle,
    description: dict.meta.catalogDescription,
    alternates: {
      canonical: `/${locale}/produits`,
      languages: { "fr-TN": "/fr/produits", "ar-TN": "/ar/produits" },
    },
    openGraph: {
      type: "website",
      title: dict.meta.catalogTitle,
      description: dict.meta.catalogDescription,
      locale: ogLocale(locale),
    },
  };
}

/** Normalises a search param that may arrive once or many times. */
function many(value: string | string[] | undefined): string[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function one(value: string | string[] | undefined): string | undefined {
  if (!value) return undefined;
  return Array.isArray(value) ? value[0] : value;
}

/** Dinars in the URL, millimes internally — the URL stays human-readable. */
function priceParam(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed * 1000 : undefined;
}

export default async function CatalogPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);
  const sp = await searchParams;

  const sortParam = one(sp.tri);
  const validSorts: SortKey[] = ["relevance", "newest", "price_asc", "price_desc"];

  const query: CatalogQuery = {
    search: one(sp.q),
    categories: many(sp.categorie),
    colors: many(sp.couleur),
    materials: many(sp.matiere),
    sizes: many(sp.taille),
    minPrice: priceParam(one(sp.prixMin)),
    maxPrice: priceParam(one(sp.prixMax)),
    inStockOnly: one(sp.stock) === "1",
    sort: validSorts.includes(sortParam as SortKey) ? (sortParam as SortKey) : "relevance",
  };

  const { products, facets, total } = await queryCatalog(query);

  return (
    <div className="shell-gutter pt-32 pb-[clamp(5rem,12vw,10rem)] lg:pt-44">
      {/* --- Editorial header ------------------------------------------- */}
      <header className="mb-12 lg:mb-16">
        <Reveal className="flex items-center gap-4">
          <span className="label-eyebrow text-brass">{dict.catalog.eyebrow}</span>
          <Reveal variant="rule" delay={140} as="span" className="block h-px w-14 bg-line-strong" />
        </Reveal>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-end lg:gap-20">
          <SplitHeadline
            as="h1"
            text={dict.catalog.title}
            delay={100}
            step={60}
            className="font-display text-display text-ink"
          />
          <Reveal delay={220}>
            <p className="prose-editorial">{dict.catalog.intro}</p>
          </Reveal>
        </div>
      </header>

      {/* useSearchParams inside the controls requires a Suspense boundary. */}
      <Suspense fallback={<div className="h-16 border-b border-line" />}>
        <CatalogControls facets={facets} total={total} />
      </Suspense>

      {/* --- Grid --------------------------------------------------------- */}
      <Suspense fallback={<ProductGridSkeleton count={6} />}>
        {products.length ? (
          <div className="mt-14 grid grid-cols-1 gap-x-6 gap-y-16 sm:grid-cols-2 lg:mt-20 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-24">
            {products.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index % 3}
                priority={index < 3}
              />
            ))}
          </div>
        ) : (
          <EmptyResults locale={locale} />
        )}
      </Suspense>
    </div>
  );
}

/**
 * No-results state. Rather than a dead end, it offers the one thing that is
 * always available when the catalogue can't help: making the piece to order.
 */
function EmptyResults({ locale }: { locale: "fr" | "ar" }) {
  const dict = getDictionary(locale);

  return (
    <div className="mt-20 flex flex-col items-center py-20 text-center lg:mt-28">
      <Reveal>
        <svg
          width="88"
          height="88"
          viewBox="0 0 88 88"
          fill="none"
          aria-hidden="true"
          className="mx-auto text-line-strong"
        >
          <circle cx="38" cy="38" r="25" stroke="currentColor" strokeWidth="1" />
          <path d="M56 56L76 76" stroke="currentColor" strokeWidth="1" />
          <path d="M28 38h20" stroke="currentColor" strokeWidth="1" />
        </svg>
      </Reveal>

      <Reveal delay={120}>
        <h2 className="font-display mt-8 text-title text-ink">{dict.catalog.noResultsTitle}</h2>
      </Reveal>

      <Reveal delay={200}>
        <p className="prose-editorial mx-auto mt-4 text-center">{dict.catalog.noResultsBody}</p>
      </Reveal>

      <Reveal delay={280} className="mt-9 flex flex-wrap items-center justify-center gap-4">
        <Button asChild variant="outline">
          <Link href={`/${locale}/produits`}>{dict.catalog.noResultsCta}</Link>
        </Button>
        <Button asChild>
          <Link href={`/${locale}/demande-devis`}>
            {dict.catalog.noResultsBespoke}
            <ButtonArrow />
          </Link>
        </Button>
      </Reveal>
    </div>
  );
}
