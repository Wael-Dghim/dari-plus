"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import { EASE, transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useCart } from "@/components/providers/cart-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { Button, ButtonArrow } from "@/components/ui/button";
import { QuantityStepper } from "@/components/cart/quantity-stepper";

/**
 * Cart drawer.
 *
 * Slides in from the inline-end edge — the right in French, the left in Arabic
 * — so it always emerges from the side the cart button lives on. Radix supplies
 * the focus trap, escape handling and scroll lock; Motion supplies the glide.
 */
export function CartDrawer() {
  const { cart, open, closeCart, remove, setQuantity } = useCart();
  const { dict, L, t, href, isRtl, locale } = useLocale();

  const hasLines = cart.lines.length > 0;
  const remaining = cart.totals.freeShippingThreshold - cart.totals.subtotal;

  return (
    <Dialog.Root open={open} onOpenChange={(next) => (next ? null : closeCart())}>
      <AnimatePresence>
        {open ? (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4, ease: EASE.outQuint }}
                className="fixed inset-0 z-90 bg-ink/35 backdrop-blur-[2px]"
              />
            </Dialog.Overlay>

            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.aside
                // `x` is signed by direction so the panel enters from the
                // inline-end edge in both writing directions.
                initial={{ x: isRtl ? "-100%" : "100%" }}
                animate={{ x: 0 }}
                exit={{ x: isRtl ? "-100%" : "100%" }}
                transition={transitions.drawer}
                className={cn(
                  "fixed inset-y-0 z-100 flex w-full max-w-[30rem] flex-col",
                  "bg-shell shadow-[0_0_80px_rgba(22,19,15,0.18)]",
                  isRtl ? "start-0" : "end-0",
                )}
              >
                {/* --- Header ------------------------------------------- */}
                <header className="flex items-center justify-between border-b border-line px-7 py-6">
                  <Dialog.Title className="label-eyebrow text-ink">
                    {dict.cart.drawerTitle}
                  </Dialog.Title>
                  <Dialog.Close
                    className={cn(
                      "group/close -me-2 flex size-10 items-center justify-center",
                      "text-stone transition-colors duration-200 hover:text-ink",
                    )}
                    aria-label={dict.common.close}
                  >
                    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
                      <path
                        d="M1 1L14 14M14 1L1 14"
                        stroke="currentColor"
                        strokeWidth="1.2"
                        className="origin-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/close:rotate-90"
                      />
                    </svg>
                  </Dialog.Close>
                </header>

                {/* --- Lines -------------------------------------------- */}
                {hasLines ? (
                  <>
                    <div className="flex-1 overflow-y-auto overscroll-contain px-7">
                      {cart.removed.length > 0 ? (
                        <p className="mt-5 border border-line bg-canvas/60 px-4 py-3 text-[0.8125rem] text-stone">
                          {dict.cart.linesRemoved}
                        </p>
                      ) : null}

                      <ul className="divide-y divide-line">
                        <AnimatePresence initial={false}>
                          {cart.lines.map((line) => (
                            <motion.li
                              key={line.variantId}
                              layout
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                              transition={{ duration: 0.36, ease: EASE.outQuint }}
                              className="overflow-hidden"
                            >
                              <div className="flex gap-5 py-6">
                                <Link
                                  href={href(`/produits/${line.slug}`)}
                                  onClick={closeCart}
                                  className="relative aspect-4/5 w-24 shrink-0 overflow-hidden bg-canvas"
                                >
                                  <Image
                                    src={line.image}
                                    alt={L(line.name)}
                                    fill
                                    sizes="96px"
                                    className="object-cover"
                                  />
                                </Link>

                                <div className="flex min-w-0 flex-1 flex-col">
                                  <p className="label-meta text-mist">
                                    {L(line.categoryName)}
                                  </p>
                                  <Link
                                    href={href(`/produits/${line.slug}`)}
                                    onClick={closeCart}
                                    className="font-display text-xl leading-tight text-ink transition-opacity hover:opacity-60"
                                  >
                                    {L(line.name)}
                                  </Link>

                                  <p className="mt-1.5 flex items-center gap-2 text-[0.8125rem] text-stone">
                                    <span
                                      aria-hidden="true"
                                      className="inline-block size-3 rounded-full border border-line-strong"
                                      style={{ backgroundColor: line.colorHex }}
                                    />
                                    <span>{L(line.colorName)}</span>
                                    <span className="text-line-strong">·</span>
                                    <span className="numeral">{L(line.sizeLabel)}</span>
                                  </p>

                                  {line.stockLimited !== null ? (
                                    <p className="mt-1 text-[0.75rem] text-clay">
                                      {dict.cart.stockAdjusted}
                                    </p>
                                  ) : null}

                                  <div className="mt-auto flex items-end justify-between gap-3 pt-4">
                                    <QuantityStepper
                                      value={line.quantity}
                                      onChange={(next) => setQuantity(line.variantId, next)}
                                      onRemove={() => remove(line.variantId)}
                                      size="sm"
                                    />
                                    <span className="numeral text-[0.9375rem] text-ink">
                                      {formatPrice(line.lineTotal, locale)}
                                    </span>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => remove(line.variantId)}
                                    className="mt-2 self-start text-[0.75rem] text-mist underline underline-offset-4 transition-colors hover:text-danger"
                                  >
                                    {t(dict.cart.removeItem, { name: L(line.name) })}
                                  </button>
                                </div>
                              </div>
                            </motion.li>
                          ))}
                        </AnimatePresence>
                      </ul>
                    </div>

                    {/* --- Summary ---------------------------------------- */}
                    <footer className="border-t border-line bg-paper px-7 py-6">
                      {remaining > 0 ? (
                        <div className="mb-5">
                          <p className="mb-2 text-[0.8125rem] text-stone">
                            {t(dict.cart.freeShippingHint, {
                              amount: formatPrice(remaining, locale),
                            })}
                          </p>
                          <div className="h-px w-full bg-line">
                            <motion.div
                              className="h-px bg-brass"
                              initial={false}
                              animate={{
                                scaleX: Math.min(
                                  cart.totals.subtotal / cart.totals.freeShippingThreshold,
                                  1,
                                ),
                              }}
                              transition={transitions.medium}
                              style={{ transformOrigin: isRtl ? "right" : "left" }}
                            />
                          </div>
                        </div>
                      ) : (
                        <p className="mb-5 text-[0.8125rem] text-sage">
                          {dict.cart.freeShippingReached}
                        </p>
                      )}

                      <dl className="mb-5 flex items-baseline justify-between">
                        <dt className="label-meta text-stone">{dict.cart.subtotal}</dt>
                        <dd className="numeral font-display text-2xl text-ink">
                          {formatPrice(cart.totals.subtotal, locale)}
                        </dd>
                      </dl>

                      <p className="mb-5 text-[0.75rem] text-mist">{dict.cart.taxNote}</p>

                      <div className="flex flex-col gap-3">
                        <Button asChild size="lg" className="w-full">
                          <Link href={href("/commande")} onClick={closeCart}>
                            {dict.cart.checkout}
                            <ButtonArrow />
                          </Link>
                        </Button>
                        <Button asChild variant="link" size="inline" className="self-center">
                          <Link href={href("/panier")} onClick={closeCart}>
                            {dict.cart.viewCart}
                          </Link>
                        </Button>
                      </div>
                    </footer>
                  </>
                ) : (
                  /* --- Empty state --------------------------------------- */
                  <div className="flex flex-1 flex-col items-center justify-center px-10 text-center">
                    <EmptyCartMark />
                    <p className="mt-8 font-display text-3xl text-ink">{dict.cart.empty}</p>
                    <p className="prose-editorial mt-3 text-center">{dict.cart.emptyBody}</p>
                    <Button asChild variant="outline" className="mt-8">
                      <Link href={href("/produits")} onClick={closeCart}>
                        {dict.cart.emptyCta}
                        <ButtonArrow />
                      </Link>
                    </Button>
                  </div>
                )}
              </motion.aside>
            </Dialog.Content>
          </Dialog.Portal>
        ) : null}
      </AnimatePresence>
    </Dialog.Root>
  );
}

/** A drawn, empty crate — quieter than an icon font and on-brand. */
function EmptyCartMark() {
  return (
    <svg
      width="72"
      height="72"
      viewBox="0 0 72 72"
      fill="none"
      aria-hidden="true"
      className="text-line-strong"
    >
      <motion.path
        d="M12 22 H60 L55 60 H17 Z"
        stroke="currentColor"
        strokeWidth="1"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.1, ease: EASE.outQuint }}
      />
      <motion.path
        d="M25 22 V14 a11 11 0 0 1 22 0 v8"
        stroke="currentColor"
        strokeWidth="1"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.9, delay: 0.35, ease: EASE.outQuint }}
      />
    </svg>
  );
}
