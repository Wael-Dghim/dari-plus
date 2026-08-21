"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import type { Cart } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import { EASE, transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useCart } from "@/components/providers/cart-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { Button, ButtonArrow } from "@/components/ui/button";
import { QuantityStepper } from "@/components/cart/quantity-stepper";
import { Reveal } from "@/components/motion/reveal";
import { SplitHeadline } from "@/components/motion/split-headline";

/**
 * Full cart.
 *
 * Reads from the cart context rather than the server prop after first paint, so
 * this page and the drawer can never disagree. Lines animate out on removal and
 * the summary column is sticky on desktop.
 */
export function CartPage({ initialCart }: { initialCart: Cart }) {
  const { dict, L, t, locale, href } = useLocale();
  const { cart: liveCart, setQuantity, remove } = useCart();

  const cart = liveCart.lines.length || initialCart.lines.length === 0 ? liveCart : initialCart;
  const empty = cart.lines.length === 0;

  return (
    <div className="shell-gutter pt-32 pb-[clamp(5rem,12vw,10rem)] lg:pt-44">
      <header className="mb-12 lg:mb-16">
        <Reveal className="flex items-center gap-4">
          <span className="label-eyebrow text-brass">{dict.cart.title}</span>
          <Reveal variant="rule" delay={140} as="span" className="block h-px w-14 bg-line-strong" />
        </Reveal>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
          <SplitHeadline
            as="h1"
            text={dict.cart.title}
            delay={100}
            step={60}
            className="font-display text-display text-ink"
          />
          {!empty ? (
            <p className="numeral label-meta text-mist">
              {cart.totals.itemCount === 1
                ? `1 ${dict.cart.item}`
                : `${cart.totals.itemCount} ${dict.cart.items}`}
            </p>
          ) : null}
        </div>
      </header>

      {empty ? (
        <EmptyCart />
      ) : (
        <div className="grid gap-14 lg:grid-cols-[1.5fr_1fr] lg:gap-20">
          {/* --- Lines ---------------------------------------------------- */}
          <div>
            {cart.removed.length ? (
              <p className="mb-8 border-s-2 border-clay bg-canvas/60 px-5 py-4 text-[0.9375rem] text-stone">
                {dict.cart.linesRemoved}
              </p>
            ) : null}

            <ul className="border-t border-line">
              <AnimatePresence initial={false}>
                {cart.lines.map((line) => (
                  <motion.li
                    key={line.variantId}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.36, ease: EASE.outQuint }}
                    className="overflow-hidden border-b border-line"
                  >
                    <div className="flex gap-6 py-7 sm:gap-8">
                      <Link
                        href={href(`/produits/${line.slug}`)}
                        className="relative aspect-4/5 w-28 shrink-0 overflow-hidden bg-canvas sm:w-36"
                      >
                        <Image
                          src={line.image}
                          alt={L(line.name)}
                          fill
                          sizes="(min-width: 640px) 144px, 112px"
                          className="object-cover transition-transform duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105"
                        />
                      </Link>

                      <div className="flex min-w-0 flex-1 flex-col">
                        <p className="label-meta text-mist">{L(line.categoryName)}</p>

                        <Link
                          href={href(`/produits/${line.slug}`)}
                          className="mt-1 font-display text-2xl leading-tight text-ink transition-opacity hover:opacity-60"
                        >
                          {L(line.name)}
                        </Link>

                        <dl className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[0.875rem] text-stone">
                          <div className="flex items-center gap-2">
                            <dt className="sr-only">{dict.product.color}</dt>
                            <dd className="flex items-center gap-2">
                              <span
                                aria-hidden="true"
                                className="inline-block size-3.5 rounded-full border border-line-strong"
                                style={{ backgroundColor: line.colorHex }}
                              />
                              {L(line.colorName)}
                            </dd>
                          </div>
                          <div className="flex items-center gap-2">
                            <dt className="sr-only">{dict.product.dimensions}</dt>
                            <dd className="numeral">{L(line.sizeLabel)}</dd>
                          </div>
                          <div className="flex items-center gap-2">
                            <dt className="sr-only">{dict.product.specSku}</dt>
                            <dd className="numeral text-mist">{line.sku}</dd>
                          </div>
                        </dl>

                        {line.stockLimited !== null ? (
                          <p className="mt-2 text-[0.8125rem] text-clay">
                            {dict.cart.stockAdjusted}
                          </p>
                        ) : null}

                        <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-5">
                          <QuantityStepper
                            value={line.quantity}
                            onChange={(next) => setQuantity(line.variantId, next)}
                            onRemove={() => remove(line.variantId)}
                          />

                          <div className="text-end">
                            <p className="numeral font-display text-2xl text-ink">
                              {formatPrice(line.lineTotal, locale)}
                            </p>
                            {line.quantity > 1 ? (
                              <p className="numeral mt-0.5 text-[0.75rem] text-mist">
                                {formatPrice(line.unitPrice, locale)} × {line.quantity}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => remove(line.variantId)}
                          className="mt-4 self-start text-[0.8125rem] text-mist underline underline-offset-4 transition-colors hover:text-danger"
                        >
                          {t(dict.cart.removeItem, { name: L(line.name) })}
                        </button>
                      </div>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>

            <div className="mt-10">
              <Button asChild variant="link" size="inline">
                <Link href={href("/produits")}>
                  <span className="inline-block rtl:-scale-x-100">←</span>
                  {dict.cart.continueShopping}
                </Link>
              </Button>
            </div>
          </div>

          {/* --- Summary -------------------------------------------------- */}
          <aside className="lg:sticky lg:top-32 lg:self-start">
            <div className="border border-line bg-shell p-8 lg:p-10">
              <h2 className="label-eyebrow text-mist">{dict.checkout.summary}</h2>

              <dl className="mt-7 flex flex-col gap-4">
                <SummaryRow label={dict.cart.subtotal}>
                  <AnimatedAmount value={cart.totals.subtotal} />
                </SummaryRow>

                <SummaryRow label={dict.cart.shipping}>
                  {cart.totals.shipping === 0 ? (
                    <span className="text-sage">{dict.cart.shippingFree}</span>
                  ) : (
                    <AnimatedAmount value={cart.totals.shipping} />
                  )}
                </SummaryRow>
              </dl>

              <div className="mt-7 flex items-baseline justify-between border-t border-line pt-6">
                <span className="label-meta text-ink">{dict.cart.total}</span>
                <span className="numeral font-display text-3xl text-ink">
                  <AnimatedAmount value={cart.totals.total} />
                </span>
              </div>

              {cart.totals.subtotal < cart.totals.freeShippingThreshold ? (
                <div className="mt-6">
                  <p className="mb-2 text-[0.8125rem] text-stone">
                    {t(dict.cart.freeShippingHint, {
                      amount: formatPrice(
                        cart.totals.freeShippingThreshold - cart.totals.subtotal,
                        locale,
                      ),
                    })}
                  </p>
                  <div className="h-px w-full bg-line">
                    <motion.div
                      className="h-px origin-left bg-brass rtl:origin-right"
                      initial={false}
                      animate={{
                        scaleX: Math.min(
                          cart.totals.subtotal / cart.totals.freeShippingThreshold,
                          1,
                        ),
                      }}
                      transition={transitions.medium}
                    />
                  </div>
                </div>
              ) : null}

              <Button asChild size="lg" className="mt-8 w-full">
                <Link href={href("/commande")}>
                  {dict.cart.checkout}
                  <ButtonArrow />
                </Link>
              </Button>

              <p className="mt-5 text-[0.75rem] leading-relaxed text-mist">
                {dict.cart.taxNote}
              </p>
            </div>

            {/* Bespoke prompt, so the cart is also a route to the other path. */}
            <div className="mt-6 border border-line px-8 py-7">
              <p className="text-[0.9375rem] text-stone">{dict.product.quoteHint}</p>
              <Button asChild variant="link" size="inline" className="mt-3">
                <Link href={href("/demande-devis")}>
                  {dict.home.bespokeCta}
                  <ButtonArrow />
                </Link>
              </Button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

function SummaryRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-[0.9375rem] text-stone">{label}</dt>
      <dd className="numeral text-[0.9375rem] text-ink">{children}</dd>
    </div>
  );
}

/** Amounts slide rather than snap, so a quantity change reads as a recalculation. */
function AnimatedAmount({ value }: { value: number }) {
  const { locale } = useLocale();

  return (
    <span className="relative inline-block overflow-hidden align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: "60%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: "-60%", opacity: 0 }}
          transition={{ duration: 0.28, ease: EASE.outQuint }}
          className="inline-block"
        >
          {formatPrice(value, locale)}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function EmptyCart() {
  const { dict, href } = useLocale();

  return (
    <div className="flex flex-col items-center py-20 text-center lg:py-32">
      <svg width="88" height="88" viewBox="0 0 88 88" fill="none" aria-hidden="true" className="text-line-strong">
        <motion.path
          d="M14 26 H74 L68 74 H20 Z"
          stroke="currentColor"
          strokeWidth="1"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.2, ease: EASE.outQuint }}
        />
        <motion.path
          d="M30 26 V17 a14 14 0 0 1 28 0 v9"
          stroke="currentColor"
          strokeWidth="1"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.9, delay: 0.4, ease: EASE.outQuint }}
        />
      </svg>

      <h2 className="font-display mt-10 text-title text-ink">{dict.cart.empty}</h2>
      <p className="prose-editorial mt-4 text-center">{dict.cart.emptyBody}</p>

      <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
        <Button asChild>
          <Link href={href("/produits")}>
            {dict.cart.emptyCta}
            <ButtonArrow />
          </Link>
        </Button>
        <Button asChild variant="link" size="inline">
          <Link href={href("/demande-devis")}>{dict.home.bespokeCta}</Link>
        </Button>
      </div>
    </div>
  );
}
