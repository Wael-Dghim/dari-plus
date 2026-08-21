"use client";

import Link from "next/link";
import { useState } from "react";
import type { ProductDetail } from "@/lib/types";
import { useLocale } from "@/components/providers/locale-provider";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductPurchase } from "@/components/product/product-purchase";
import { StickyBuyBar } from "@/components/product/sticky-buy-bar";
import { Reveal } from "@/components/motion/reveal";

/**
 * Joins the gallery and the purchase panel around one piece of shared state:
 * the selected colourway. Selecting a finish on the right crossfades the
 * imagery on the left — the single interaction that makes the page feel like a
 * showroom rather than a form.
 *
 * On desktop the purchase panel is sticky so the price and CTA stay reachable
 * through a long gallery; on mobile it follows the images in normal flow.
 */
export function ProductExperience({ product }: { product: ProductDetail }) {
  const { dict, L, href } = useLocale();

  const [activeColorId, setActiveColorId] = useState<string | null>(() => {
    const purchasable = product.variants.find((v) => v.available && v.stock > 0);
    return purchasable?.colorId ?? product.colors[0]?.id ?? null;
  });

  return (
    <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20 xl:gap-28">
      <div>
        <ProductGallery
          images={product.images}
          productName={L(product.name)}
          activeColorId={activeColorId}
        />
      </div>

      <div className="lg:sticky lg:top-32 lg:self-start lg:pb-16">
        <Reveal>
          <nav aria-label={dict.a11y.breadcrumb}>
            <ol className="label-meta flex flex-wrap items-center gap-2 text-mist">
              <li>
                <Link href={href("/")} className="transition-colors hover:text-ink">
                  {dict.product.breadcrumbHome}
                </Link>
              </li>
              <li aria-hidden="true" className="rtl:-scale-x-100">
                /
              </li>
              <li>
                <Link href={href("/produits")} className="transition-colors hover:text-ink">
                  {dict.product.breadcrumbCatalog}
                </Link>
              </li>
              <li aria-hidden="true" className="rtl:-scale-x-100">
                /
              </li>
              <li>
                <Link
                  href={href(`/produits?categorie=${product.category.slug}`)}
                  className="transition-colors hover:text-ink"
                >
                  {L(product.category.name)}
                </Link>
              </li>
            </ol>
          </nav>
        </Reveal>

        <Reveal delay={80}>
          <h1 className="font-display mt-5 text-display text-ink">{L(product.name)}</h1>
        </Reveal>

        <Reveal delay={160}>
          <p className="prose-editorial mt-4 max-w-[44ch]">{L(product.shortDescription)}</p>
        </Reveal>

        <Reveal delay={240} id="purchase-panel" className="mt-10 scroll-mt-24">
          <ProductPurchase
            product={product}
            activeColorId={activeColorId}
            onColorChange={setActiveColorId}
          />
        </Reveal>
      </div>

      <StickyBuyBar productName={L(product.name)} fromPrice={product.fromPrice} />
    </div>
  );
}
