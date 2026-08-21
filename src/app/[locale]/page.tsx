import type { Metadata } from "next";
import { getDictionary, ogLocale, resolveLocale } from "@/i18n";
import { getCategories, getFeaturedProducts, getMaterials } from "@/server/catalog";
import { Hero } from "@/components/home/hero";
import { Manifesto } from "@/components/home/manifesto";
import { CollectionShowcase } from "@/components/home/collection-showcase";
import { FeaturedProducts } from "@/components/home/featured-products";
import { MaterialsSection } from "@/components/home/materials-section";
import { BespokeSection, TwoPaths } from "@/components/home/bespoke-section";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);

  return {
    title: dict.meta.homeTitle,
    description: dict.meta.homeDescription,
    alternates: {
      canonical: `/${locale}`,
      languages: { "fr-TN": "/fr", "ar-TN": "/ar" },
    },
    openGraph: {
      type: "website",
      title: dict.meta.homeTitle,
      description: dict.meta.homeDescription,
      locale: ogLocale(locale),
    },
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);

  const [categories, featured, materials] = await Promise.all([
    getCategories(),
    getFeaturedProducts(6),
    getMaterials(),
  ]);

  // Organisation + website structured data. Product-level data lives on the
  // product pages, where it can carry real offers.
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "FurnitureStore",
    name: "DARI+",
    description: dict.meta.homeDescription,
    url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
    image: "/images/og-default.svg",
    priceRange: "$$$",
    address: {
      "@type": "PostalAddress",
      streetAddress: "12 rue de la Kasbah",
      addressLocality: "Tunis",
      postalCode: "1006",
      addressCountry: "TN",
    },
    areaServed: "TN",
    currenciesAccepted: "TND",
  };

  return (
    <>
      <script
        type="application/ld+json"
        // Server-generated from our own data — no user input reaches this string.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <Hero />
      <Manifesto />
      <CollectionShowcase categories={categories} />
      <FeaturedProducts products={featured} />
      <MaterialsSection materials={materials} />
      <BespokeSection />
      <TwoPaths />
    </>
  );
}
