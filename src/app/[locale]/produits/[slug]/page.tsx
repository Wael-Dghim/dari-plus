import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatPrice } from "@/lib/format";
import { getDictionary, ogLocale, resolveLocale, pick } from "@/i18n";
import { LOCALES } from "@/i18n/config";
import { getAllProductSlugs, getProductBySlug, getRelatedProducts } from "@/server/catalog";
import { ProductExperience } from "@/components/product/product-experience";
import { ProductCard } from "@/components/catalog/product-card";
import { Reveal } from "@/components/motion/reveal";
import { SplitHeadline } from "@/components/motion/split-headline";
import { Button, ButtonArrow } from "@/components/ui/button";

export async function generateStaticParams() {
  const slugs = await getAllProductSlugs();
  return LOCALES.flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = resolveLocale(rawLocale);
  const product = await getProductBySlug(slug);

  if (!product) {
    return { title: getDictionary(locale).meta.notFoundTitle };
  }

  const name = pick(product.name, locale);
  const description = pick(product.shortDescription, locale);

  return {
    title: `${name} — DARI+`,
    description,
    alternates: {
      canonical: `/${locale}/produits/${slug}`,
      languages: {
        "fr-TN": `/fr/produits/${slug}`,
        "ar-TN": `/ar/produits/${slug}`,
      },
    },
    openGraph: {
      type: "website",
      title: `${name} — DARI+`,
      description,
      locale: ogLocale(locale),
      // No `images` here on purpose: setting it would override the generated
      // PNG from ./opengraph-image.tsx. The catalogue's own artwork is SVG,
      // which every social platform refuses, so a share would end up with no
      // preview at all.
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: rawLocale, slug } = await params;
  const locale = resolveLocale(rawLocale);
  const dict = getDictionary(locale);

  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const related = await getRelatedProducts(product.id, 3);

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  /**
   * Product structured data. Offers are emitted per variant so search engines
   * see the real price spread and per-combination availability rather than a
   * single averaged figure.
   */
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: pick(product.name, locale),
    description: pick(product.description, locale),
    sku: product.variants[0]?.sku,
    category: pick(product.category.name, locale),
    brand: { "@type": "Brand", name: "DARI+" },
    image: product.images.slice(0, 4).map((image) => `${site}${image.url}`),
    material: product.materials.map((m) => pick(m.name, locale)),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "TND",
      // Schema.org expects a decimal amount; internal millimes ÷ 1000.
      lowPrice: (product.fromPrice / 1000).toFixed(3),
      highPrice: (
        Math.max(...product.variants.map((v) => v.price), product.fromPrice) / 1000
      ).toFixed(3),
      offerCount: product.variants.length,
      availability: product.variants.some((v) => v.available && v.stock > 0)
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  const specs = [
    { label: dict.product.specCategory, value: pick(product.category.name, locale) },
    {
      label: dict.product.specMaterials,
      value: product.materials.map((m) => pick(m.name, locale)).join(", "),
    },
    {
      label: dict.product.specDimensions,
      value: product.sizes.map((s) => pick(s.label, locale)).join(" · "),
    },
    { label: dict.product.specDelivery, value: dict.product.deliveryValue },
  ].filter((spec) => spec.value);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <div className="shell-gutter pt-28 lg:pt-40">
        <ProductExperience product={product} />
      </div>

      {/* --- Description + craft ------------------------------------------ */}
      <section className="shell-gutter py-[clamp(4rem,10vw,8rem)]">
        <div className="grid gap-12 border-t border-line pt-14 lg:grid-cols-[1fr_1fr] lg:gap-20 lg:pt-20">
          <div>
            <Reveal>
              <h2 className="label-eyebrow text-brass">{dict.product.description}</h2>
            </Reveal>
            <Reveal delay={100}>
              <p className="mt-6 max-w-[52ch] text-[1.0625rem] leading-[1.85] text-stone">
                {pick(product.description, locale)}
              </p>
            </Reveal>

            <Reveal delay={180} className="mt-12">
              <h2 className="label-eyebrow text-brass">{dict.product.craftTitle}</h2>
            </Reveal>
            <Reveal delay={240}>
              <p className="mt-6 max-w-[52ch] text-[1.0625rem] leading-[1.85] text-stone">
                {pick(product.craft, locale)}
              </p>
            </Reveal>
          </div>

          <div>
            <Reveal>
              <h2 className="label-eyebrow text-brass">{dict.product.specsTitle}</h2>
            </Reveal>

            <dl className="mt-6 border-t border-line">
              {specs.map((spec, i) => (
                <Reveal
                  key={spec.label}
                  index={i}
                  className="flex flex-wrap items-baseline justify-between gap-4 border-b border-line py-4"
                >
                  <dt className="label-meta text-mist">{spec.label}</dt>
                  <dd className="numeral max-w-[60%] text-end text-[0.9375rem] text-ink">
                    {spec.value}
                  </dd>
                </Reveal>
              ))}
            </dl>

            {/* --- Material plates ---------------------------------------- */}
            {product.materials.length ? (
              <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3">
                {product.materials.map((material, i) => (
                  <Reveal key={material.id} index={i} variant="mask">
                    <div className="aspect-square overflow-hidden bg-canvas">
                      <Image
                        src={material.image}
                        alt={pick(material.name, locale)}
                        width={1200}
                        height={1200}
                        sizes="(min-width: 640px) 16vw, 40vw"
                        className="size-full object-cover"
                      />
                    </div>
                    <p className="mt-3 text-[0.8125rem] text-stone">
                      {pick(material.name, locale)}
                    </p>
                  </Reveal>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* --- Bespoke prompt ------------------------------------------------ */}
      <section className="texture-grain bg-ink text-paper">
        <div className="on-ink shell-gutter grid gap-8 py-[clamp(3.5rem,8vw,6rem)] lg:grid-cols-[1.3fr_1fr] lg:items-end lg:gap-20">
          <SplitHeadline
            as="h2"
            text={dict.home.bespokeTitle}
            delay={100}
            step={48}
            className="font-display max-w-[16ch] text-title text-paper"
          />
          <Reveal delay={200} className="flex flex-col gap-6">
            <p className="prose-editorial text-paper/60">{dict.home.bespokeBody}</p>
            <Button asChild variant="inverse" className="self-start">
              <Link href={`/${locale}/demande-devis?produit=${product.slug}`}>
                {dict.home.bespokeCta}
                <ButtonArrow />
              </Link>
            </Button>
          </Reveal>
        </div>
      </section>

      {/* --- Related ------------------------------------------------------- */}
      {related.length ? (
        <section className="shell-gutter py-[clamp(4rem,10vw,8rem)]">
          <Reveal className="flex items-center gap-4">
            <h2 className="label-eyebrow text-brass">{dict.product.relatedTitle}</h2>
            <Reveal
              variant="rule"
              delay={140}
              as="span"
              className="block h-px w-14 bg-line-strong"
            />
          </Reveal>

          <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:mt-16 lg:grid-cols-3 lg:gap-x-10">
            {related.map((item, i) => (
              <ProductCard key={item.id} product={item} index={i} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Price is repeated here purely so it is present in the initial HTML
          for crawlers that do not execute the client price component. */}
      <span className="sr-only numeral">{formatPrice(product.fromPrice, locale)}</span>
    </>
  );
}
