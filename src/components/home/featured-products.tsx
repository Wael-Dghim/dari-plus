"use client";

import Link from "next/link";
import type { ProductCard as ProductCardData } from "@/lib/types";
import { useLocale } from "@/components/providers/locale-provider";
import { Button, ButtonArrow } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/section-heading";
import { ProductCard } from "@/components/catalog/product-card";

/**
 * Featured selection.
 *
 * A three-column grid on desktop, but the first card spans two columns and sits
 * lower than its neighbours — enough asymmetry to keep it from reading as a
 * generic shop grid, without sacrificing scannability.
 */
export function FeaturedProducts({ products }: { products: ProductCardData[] }) {
  const { dict, href } = useLocale();

  if (!products.length) return null;

  const [lead, ...rest] = products;

  return (
    <section className="shell-gutter py-[clamp(5rem,12vw,10rem)]">
      <SectionHeading
        eyebrow={dict.home.featuredEyebrow}
        title={dict.home.featuredTitle}
        body={dict.home.featuredBody}
        align="wide"
        action={
          <Button asChild variant="link" size="inline">
            <Link href={href("/produits")}>
              {dict.home.featuredCta}
              <ButtonArrow />
            </Link>
          </Button>
        }
      />

      <div className="mt-16 grid grid-cols-1 gap-x-8 gap-y-16 sm:grid-cols-2 lg:mt-24 lg:grid-cols-6 lg:gap-x-10 lg:gap-y-24">
        {/* Lead card: wider, and offset downwards on desktop. */}
        <div className="sm:col-span-2 lg:col-span-3 lg:pt-16">
          <ProductCard
            product={lead}
            index={0}
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
          />
        </div>

        {rest.slice(0, 2).map((product, i) => (
          <div key={product.id} className="lg:col-span-3">
            <ProductCard
              product={product}
              index={i + 1}
              sizes="(min-width: 1024px) 50vw, (min-width: 640px) 50vw, 100vw"
            />
          </div>
        ))}

        {rest.slice(2, 5).map((product, i) => (
          <div key={product.id} className="lg:col-span-2">
            <ProductCard
              product={product}
              index={i}
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
