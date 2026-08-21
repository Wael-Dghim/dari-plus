"use client";

import Link from "next/link";
import type { ProductCard as ProductCardData } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/locale-provider";
import { Button, ButtonArrow } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/section-heading";
import { ProductCard } from "@/components/catalog/product-card";

/**
 * Featured selection.
 *
 * A flush three-up grid. Equal widths, aligned tops, generous gutters.
 *
 * Two earlier versions tried to be clever here and both failed. Mixed column
 * spans (`col-span-3` beside `col-span-2` on a 6-track grid) don't tile: rows
 * break ragged and leave orphaned gaps, and identical photography renders at
 * wildly different scales. Offsetting the centre column then read as sagging
 * rather than as rhythm — a 96px step against a 1000px card is below the
 * threshold where an offset looks deliberate.
 *
 * The lesson worth keeping: at this card size, asymmetry has to be emphatic to
 * register as intent. Anything subtle just looks like a mistake, so the grid
 * stays aligned and the editorial quality comes from the card itself, the
 * photography and the whitespace around it.
 */
export function FeaturedProducts({ products }: { products: ProductCardData[] }) {
  const { dict, href } = useLocale();

  if (!products.length) return null;

  // Three per row, so the stepped column offsets stay coherent.
  const shown = products.slice(0, 6);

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

      <div
        className={cn(
          "mt-16 grid grid-cols-1 gap-x-6 gap-y-14",
          "sm:grid-cols-2 sm:gap-x-8",
          "lg:mt-24 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-20",
        )}
      >
        {shown.map((product, i) => (
          <ProductCard
            key={product.id}
            product={product}
            index={i % 3}
            // Only the first row is above the fold.
            priority={i < 3}
            sizes="(min-width: 1024px) 31vw, (min-width: 640px) 46vw, 92vw"
          />
        ))}
      </div>
    </section>
  );
}
