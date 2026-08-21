"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { ProductCard as ProductCardData } from "@/lib/types";
import { formatFromPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/locale-provider";
import { Reveal } from "@/components/motion/reveal";

/**
 * Catalogue card.
 *
 * The hover choreography is one gesture in four parts: the primary image scales
 * up a touch while the alternate crossfades over it, the name shifts a few
 * pixels along the reading direction, the swatch row lifts into view, and a
 * hairline draws itself under the whole card. Everything is transform and
 * opacity, so a grid of twenty cards costs nothing to animate.
 *
 * Hovering a swatch previews that colourway — the customer can scan finishes
 * across the whole grid without opening a single product.
 */
export function ProductCard({
  product,
  index = 0,
  priority = false,
  sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw",
}: {
  product: ProductCardData;
  index?: number;
  /** Set on the first row so the LCP image isn't lazy-loaded. */
  priority?: boolean;
  sizes?: string;
}) {
  const { dict, L, locale, href } = useLocale();
  const [previewColor, setPreviewColor] = useState<string | null>(null);

  // A previewed swatch wins; otherwise the alternate image is the hover state.
  const activeImage = previewColor ?? product.hoverImage;

  return (
    <Reveal index={index} className="group/card relative">
      <Link
        href={href(`/produits/${product.slug}`)}
        className="block focus-visible:outline-offset-8"
      >
        <div className="relative aspect-4/5 overflow-hidden bg-canvas">
          <Image
            src={product.image}
            alt={L(product.name)}
            fill
            sizes={sizes}
            priority={priority}
            className={cn(
              "object-cover transition-transform duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
              "group-hover/card:scale-[1.045] motion-reduce:transition-none",
            )}
          />

          {activeImage ? (
            <Image
              key={activeImage}
              src={activeImage}
              alt=""
              aria-hidden="true"
              fill
              sizes={sizes}
              className={cn(
                "object-cover opacity-0 transition-opacity duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                previewColor
                  ? "opacity-100"
                  : "group-hover/card:opacity-100 motion-reduce:group-hover/card:opacity-0",
              )}
            />
          ) : null}

          {/* Status, stated once and quietly. */}
          {!product.inStock || product.madeToOrder ? (
            <span
              className={cn(
                "label-eyebrow absolute start-4 top-4 bg-paper/92 px-3 py-2 text-ink",
                "backdrop-blur-sm",
              )}
            >
              {product.madeToOrder ? dict.catalog.madeToOrder : dict.catalog.outOfStock}
            </span>
          ) : null}

          {/* CTA rises from the lower edge on hover. Decorative — the whole
              card is already the link, so it is hidden from assistive tech. */}
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center",
              "bg-gradient-to-t from-ink/55 to-transparent pb-5 pt-14",
              "translate-y-full opacity-0 transition-[transform,opacity] duration-[520ms]",
              "ease-[cubic-bezier(0.22,1,0.36,1)]",
              "group-hover/card:translate-y-0 group-hover/card:opacity-100",
              "motion-reduce:transition-none",
            )}
          >
            <span className="label-eyebrow text-paper">{dict.common.discover}</span>
          </span>
        </div>

        <div className="relative pt-5">
          <p className="label-meta text-mist">{L(product.category.name)}</p>

          <h3
            className={cn(
              "mt-2 font-display text-[1.6rem] leading-tight text-ink",
              "transition-transform duration-[520ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
              "group-hover/card:translate-x-1 rtl:group-hover/card:-translate-x-1",
              "motion-reduce:transition-none",
            )}
          >
            {L(product.name)}
          </h3>

          <p className="numeral mt-1.5 text-[0.9375rem] text-stone">
            {formatFromPrice(product.fromPrice, locale)}
          </p>

          {/* Hairline that draws itself under the card on hover. */}
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-line-strong rtl:origin-right",
              "transition-transform duration-[620ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
              "group-hover/card:scale-x-100",
            )}
          />
        </div>
      </Link>

      {/* Swatches sit outside the link so each is independently focusable and
          previewable without navigating. */}
      {product.colors.length > 1 ? (
        <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
          {product.colors.slice(0, 6).map((color, i) => (
            <button
              key={color.id}
              type="button"
              onMouseEnter={() => setPreviewColor(color.image)}
              onFocus={() => setPreviewColor(color.image)}
              onMouseLeave={() => setPreviewColor(null)}
              onBlur={() => setPreviewColor(null)}
              // Previewing is a hover affordance, not a selection — clicking
              // goes to the product, where the choice actually means something.
              onClick={() => setPreviewColor(color.image)}
              aria-label={`${L(color.name)} — ${L(product.name)}`}
              className={cn(
                "size-3.5 rounded-full border border-line-strong",
                "transition-transform duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                "hover:scale-125 focus-visible:scale-125",
                "motion-reduce:transition-none",
              )}
              style={{
                backgroundColor: color.hex,
                transitionDelay: `${i * 24}ms`,
              }}
            />
          ))}

          {product.sizeLabels.length ? (
            <span className="numeral ms-1 text-[0.75rem] text-mist">
              {product.sizeLabels.length > 1
                ? `${product.sizeLabels.length} ${dict.product.dimensions.toLowerCase()}`
                : L(product.sizeLabels[0])}
            </span>
          ) : null}
        </div>
      ) : null}
    </Reveal>
  );
}
