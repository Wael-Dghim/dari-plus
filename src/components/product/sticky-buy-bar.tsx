"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { formatPrice } from "@/lib/format";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/locale-provider";

/**
 * Sticky purchase bar (mobile).
 *
 * On a phone the price and the add-to-cart button scroll away within one swipe
 * of the gallery, and the customer then reads the description with no way to
 * act on it. This bar reappears once the main purchase panel has left the
 * viewport and hides again when it returns, so the control is never duplicated
 * on screen.
 *
 * It does not hold its own state: pressing it scrolls back to the real panel,
 * where the size and finish are chosen. A second add-to-cart button with its
 * own idea of the selected variant is exactly how carts end up with the wrong
 * item in them.
 */
export function StickyBuyBar({
  productName,
  fromPrice,
  targetId = "purchase-panel",
}: {
  productName: string;
  fromPrice: number;
  targetId?: string;
}) {
  const { dict, locale } = useLocale();
  const [visible, setVisible] = useState(false);
  const seen = useRef(false);

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) seen.current = true;
        // Only after the real panel has been on screen once — otherwise the bar
        // appears before the customer has even reached the product.
        setVisible(seen.current && !entry.isIntersecting);
      },
      { rootMargin: "-72px 0px 0px 0px", threshold: 0 },
    );

    io.observe(target);
    return () => io.disconnect();
  }, [targetId]);

  const scrollToPanel = () => {
    document.getElementById(targetId)?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          initial={{ y: "110%" }}
          animate={{ y: 0 }}
          exit={{ y: "110%" }}
          transition={{ duration: 0.44, ease: EASE.material }}
          className={cn(
            "fixed inset-x-0 bottom-0 z-70 lg:hidden",
            "border-t border-line bg-paper/95 backdrop-blur-xl",
            // Clears the iOS home indicator.
            "pb-[env(safe-area-inset-bottom)]",
          )}
        >
          <div className="flex items-center gap-4 px-5 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.9375rem] leading-tight text-ink">
                {productName}
              </p>
              <p className="numeral mt-0.5 text-[0.8125rem] text-stone">
                {formatPrice(fromPrice, locale)}
              </p>
            </div>

            <button
              type="button"
              onClick={scrollToPanel}
              className={cn(
                "label-eyebrow shrink-0 bg-ink px-6 py-4 text-paper",
                "transition-transform duration-200 active:scale-[0.97]",
              )}
            >
              {dict.product.addToCart}
            </button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
