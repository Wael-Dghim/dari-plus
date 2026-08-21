"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import type { ProductDetail } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import { EASE, transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useCart } from "@/components/providers/cart-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { Button, ButtonArrow } from "@/components/ui/button";
import { QuantityStepper } from "@/components/cart/quantity-stepper";

/**
 * Variant selection and purchase.
 *
 * The variant matrix is sparse on purpose — not every size exists in every
 * finish. Three distinct states are surfaced rather than collapsed into one
 * "disabled":
 *
 *   offered + in stock      → selectable
 *   offered + out of stock  → selectable, but the CTA becomes a restock notice
 *   not offered at all      → struck through, with the bespoke route offered
 *
 * That distinction matters commercially: "we don't make it" and "we've sold
 * out" lead the customer to different places, and flattening them loses a sale.
 */
export function ProductPurchase({
  product,
  activeColorId,
  onColorChange,
}: {
  product: ProductDetail;
  activeColorId: string | null;
  onColorChange: (colorId: string) => void;
}) {
  const { dict, L, t, locale, href } = useLocale();
  const { add, pending } = useCart();

  const [sizeId, setSizeId] = useState<string>(() => {
    // Open on the first size that is actually purchasable, so the default
    // selection is one the customer can act on.
    const purchasable = product.variants.find((v) => v.available && v.stock > 0);
    return purchasable?.sizeId ?? product.sizes[0]?.id ?? "";
  });

  const colorId =
    activeColorId ??
    product.variants.find((v) => v.sizeId === sizeId && v.available)?.colorId ??
    product.colors[0]?.id ??
    "";

  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  /* --- Matrix lookups ---------------------------------------------------- */

  const byPair = useMemo(() => {
    const map = new Map<string, (typeof product.variants)[number]>();
    for (const variant of product.variants) {
      map.set(`${variant.sizeId}|${variant.colorId}`, variant);
    }
    return map;
  }, [product.variants]);

  const selected = byPair.get(`${sizeId}|${colorId}`) ?? null;

  /** Sizes offered at all, in the currently selected colour. */
  const sizeState = (id: string) => {
    const variant = byPair.get(`${id}|${colorId}`);
    if (!variant) return "unoffered" as const;
    return variant.available && variant.stock > 0 ? "available" : ("oos" as const);
  };

  const colorState = (id: string) => {
    const variant = byPair.get(`${sizeId}|${id}`);
    if (!variant) return "unoffered" as const;
    return variant.available && variant.stock > 0 ? "available" : ("oos" as const);
  };

  /**
   * Picking a size that doesn't exist in the current colour moves the colour
   * to one that does, rather than dropping the customer into a dead state.
   */
  const chooseSize = (nextSizeId: string) => {
    setSizeId(nextSizeId);
    if (!byPair.has(`${nextSizeId}|${colorId}`)) {
      const fallback =
        product.variants.find(
          (v) => v.sizeId === nextSizeId && v.available && v.stock > 0,
        ) ?? product.variants.find((v) => v.sizeId === nextSizeId);
      if (fallback) onColorChange(fallback.colorId);
    }
  };

  const chooseColor = (nextColorId: string) => {
    onColorChange(nextColorId);
    if (!byPair.has(`${sizeId}|${nextColorId}`)) {
      const fallback =
        product.variants.find(
          (v) => v.colorId === nextColorId && v.available && v.stock > 0,
        ) ?? product.variants.find((v) => v.colorId === nextColorId);
      if (fallback) setSizeId(fallback.sizeId);
    }
  };

  const price = selected?.price ?? product.fromPrice;
  const purchasable = Boolean(selected && selected.available && selected.stock > 0);
  const lowStock = selected && selected.stock > 0 && selected.stock <= 3;

  const onAdd = async () => {
    if (!selected || !purchasable) return;
    const ok = await add(selected.id, quantity);
    if (ok) {
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 2200);
    }
  };

  return (
    <div className="flex flex-col">
      {/* --- Price -------------------------------------------------------- */}
      <div className="flex items-baseline gap-4">
        <span className="relative block h-[2.6rem] overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={price}
              initial={{ y: "60%", opacity: 0 }}
              animate={{ y: "0%", opacity: 1 }}
              exit={{ y: "-60%", opacity: 0 }}
              transition={{ duration: 0.34, ease: EASE.outQuint }}
              className="numeral font-display block text-[2rem] leading-[2.6rem] text-ink"
            >
              {formatPrice(price, locale)}
            </motion.span>
          </AnimatePresence>
        </span>

        <AvailabilityTag
          state={
            !selected
              ? "unoffered"
              : product.madeToOrder
                ? "madeToOrder"
                : purchasable
                  ? "inStock"
                  : "oos"
          }
        />
      </div>

      {/* --- Sizes -------------------------------------------------------- */}
      <fieldset className="mt-10">
        <legend className="label-eyebrow mb-4 text-mist">{dict.product.dimensions}</legend>
        <div className="flex flex-wrap gap-2.5">
          {product.sizes.map((size) => {
            const state = sizeState(size.id);
            const active = size.id === sizeId;

            return (
              <button
                key={size.id}
                type="button"
                onClick={() => chooseSize(size.id)}
                aria-pressed={active}
                aria-label={`${t(dict.a11y.sizeOption, { name: L(size.label) })}${
                  state === "unoffered" ? ` — ${dict.a11y.unavailable}` : ""
                }`}
                className={cn(
                  "numeral relative border px-4 py-3 text-[0.8125rem] transition-all duration-[280ms]",
                  "ease-[cubic-bezier(0.22,1,0.36,1)]",
                  active
                    ? "border-ink bg-ink text-paper"
                    : "border-line-strong text-stone hover:border-ink hover:text-ink",
                  state === "unoffered" && !active && "text-mist/60 hover:border-line-strong hover:text-mist/60",
                )}
              >
                {L(size.label)}
                {/* A struck-through option reads as "not made" at a glance,
                    which a greyed-out one does not. */}
                {state === "unoffered" ? (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute inset-x-2 top-1/2 h-px -rotate-6",
                      active ? "bg-paper/60" : "bg-mist/50",
                    )}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* --- Colours ------------------------------------------------------ */}
      <fieldset className="mt-9">
        <legend className="label-eyebrow mb-4 text-mist">
          {dict.product.finish}
          <AnimatePresence mode="wait">
            <motion.span
              key={colorId}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="ms-3 normal-case tracking-normal text-ink"
            >
              {L(product.colors.find((c) => c.id === colorId)?.name)}
            </motion.span>
          </AnimatePresence>
        </legend>

        <div className="flex flex-wrap gap-3.5">
          {product.colors.map((color) => {
            const state = colorState(color.id);
            const active = color.id === colorId;

            return (
              <button
                key={color.id}
                type="button"
                onClick={() => chooseColor(color.id)}
                aria-pressed={active}
                aria-label={`${t(dict.a11y.colorSwatch, { name: L(color.name) })}${
                  state === "unoffered" ? ` — ${dict.a11y.unavailable}` : ""
                }`}
                title={L(color.name)}
                className={cn(
                  "group/sw relative flex size-11 items-center justify-center rounded-full",
                  "transition-transform duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                  "hover:scale-105",
                )}
              >
                <span
                  className="absolute inset-0 rounded-full border border-line-strong bg-cover bg-center"
                  style={{
                    backgroundColor: color.hex,
                    backgroundImage: color.image ? `url(${color.image})` : undefined,
                  }}
                />

                {/* Selection ring animates outward rather than snapping on. */}
                <motion.span
                  aria-hidden="true"
                  initial={false}
                  animate={{
                    scale: active ? 1 : 0.72,
                    opacity: active ? 1 : 0,
                  }}
                  transition={transitions.fast}
                  className="absolute -inset-1.5 rounded-full border border-ink"
                />

                {state === "unoffered" ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-1 top-1/2 h-px -rotate-45 bg-paper/90 mix-blend-difference"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* --- Unavailable notice ------------------------------------------- */}
      <AnimatePresence>
        {!selected ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.34, ease: EASE.outQuint }}
            className="overflow-hidden"
          >
            <div className="mt-7 border-s-2 border-clay bg-canvas/70 px-5 py-4">
              <p className="text-[0.9375rem] text-ink">
                {dict.product.unavailableCombination}
              </p>
              <p className="mt-1.5 text-[0.875rem] leading-relaxed text-stone">
                {dict.product.unavailableHint}
              </p>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* --- Quantity + add ----------------------------------------------- */}
      <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
        <QuantityStepper
          value={quantity}
          onChange={setQuantity}
          max={selected?.stock ? Math.min(selected.stock, 20) : 20}
          disabled={!purchasable}
        />

        <Button
          size="lg"
          onClick={onAdd}
          disabled={!purchasable || pending}
          className="flex-1"
        >
          <span className="relative flex items-center justify-center gap-3">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={justAdded ? "added" : purchasable ? "add" : "oos"}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24, ease: EASE.outQuint }}
                className="flex items-center gap-3"
              >
                {justAdded ? (
                  <>
                    <CheckMark />
                    {dict.product.added}
                  </>
                ) : purchasable ? (
                  <>
                    {dict.product.addToCart}
                    <ButtonArrow />
                  </>
                ) : (
                  dict.product.outOfStock
                )}
              </motion.span>
            </AnimatePresence>
          </span>
        </Button>
      </div>

      {/* --- Stock / made-to-order notes ----------------------------------- */}
      {lowStock && purchasable ? (
        <p className="numeral mt-4 text-[0.8125rem] text-clay">
          {t(dict.product.lowStock, { count: selected!.stock })}
        </p>
      ) : null}

      {selected && !purchasable ? (
        <p className="mt-4 text-[0.8125rem] text-stone">{dict.product.outOfStockHint}</p>
      ) : null}

      {product.madeToOrder ? (
        <p className="mt-4 text-[0.8125rem] text-stone">{dict.product.madeToOrderHint}</p>
      ) : null}

      {/* --- Bespoke route ------------------------------------------------- */}
      <div className="mt-10 border-t border-line pt-8">
        <p className="text-[0.9375rem] text-stone">{dict.product.quoteHint}</p>
        <Button asChild variant="link" size="inline" className="mt-3">
          <Link href={href(`/demande-devis?produit=${product.slug}`)}>
            {dict.product.quoteCta}
            <ButtonArrow />
          </Link>
        </Button>
      </div>
    </div>
  );
}

/* ==========================================================================
   Pieces
   ========================================================================== */

function AvailabilityTag({
  state,
}: {
  state: "inStock" | "oos" | "madeToOrder" | "unoffered";
}) {
  const { dict } = useLocale();

  const map = {
    inStock: { label: dict.product.inStock, tone: "text-sage" },
    oos: { label: dict.product.outOfStock, tone: "text-clay" },
    madeToOrder: { label: dict.product.madeToOrder, tone: "text-brass" },
    unoffered: { label: dict.product.unavailableCombination, tone: "text-mist" },
  } as const;

  const { label, tone } = map[state];

  return (
    <AnimatePresence mode="wait">
      <motion.span
        key={label}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.24 }}
        className={cn("label-meta flex items-center gap-2", tone)}
      >
        <span className="inline-block size-1.5 rounded-full bg-current" />
        {label}
      </motion.span>
    </AnimatePresence>
  );
}

function CheckMark() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <motion.path
        d="M3 8.4L6.4 11.8L13 4.6"
        stroke="currentColor"
        strokeWidth="1.6"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.4, ease: EASE.outQuint }}
      />
    </svg>
  );
}
