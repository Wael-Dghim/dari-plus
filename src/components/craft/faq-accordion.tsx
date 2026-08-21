"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/locale-provider";
import { Reveal } from "@/components/motion/reveal";

/**
 * FAQ.
 *
 * A disclosure list rather than an accordion that forces one open at a time —
 * people comparing delivery against returns should be able to read both. The
 * answer height animates via a `grid-template-rows` transition, which is the
 * one way to animate to `auto` height without measuring in JS.
 *
 * The same questions are emitted as FAQPage structured data by the page that
 * renders this, so the answers are eligible for rich results.
 */
export function FaqAccordion() {
  const { dict } = useLocale();
  const [open, setOpen] = useState<number[]>([0]);

  const items = [
    { q: dict.faq.q1, a: dict.faq.a1 },
    { q: dict.faq.q2, a: dict.faq.a2 },
    { q: dict.faq.q3, a: dict.faq.a3 },
    { q: dict.faq.q4, a: dict.faq.a4 },
    { q: dict.faq.q5, a: dict.faq.a5 },
  ];

  const toggle = (index: number) =>
    setOpen((current) =>
      current.includes(index)
        ? current.filter((i) => i !== index)
        : [...current, index],
    );

  return (
    <ul className="border-t border-line">
      {items.map((item, i) => {
        const expanded = open.includes(i);

        return (
          <Reveal as="li" key={item.q} index={i} className="border-b border-line">
            <h3>
              <button
                type="button"
                onClick={() => toggle(i)}
                aria-expanded={expanded}
                aria-controls={`faq-panel-${i}`}
                id={`faq-trigger-${i}`}
                className="group/faq flex w-full items-start gap-6 py-6 text-start"
              >
                <span className="numeral pt-1 text-[0.75rem] text-mist">
                  {String(i + 1).padStart(2, "0")}
                </span>

                <span
                  className={cn(
                    "flex-1 font-display text-[1.35rem] leading-snug transition-colors duration-300",
                    expanded ? "text-ink" : "text-stone group-hover/faq:text-ink",
                  )}
                >
                  {item.q}
                </span>

                {/* A plus that becomes a minus — the vertical stroke rotates out. */}
                <span
                  aria-hidden="true"
                  className="relative mt-2 block size-3.5 shrink-0 text-stone"
                >
                  <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-current" />
                  <motion.span
                    className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-current"
                    initial={false}
                    animate={{ rotate: expanded ? 90 : 0, opacity: expanded ? 0 : 1 }}
                    transition={{ duration: 0.34, ease: EASE.outQuint }}
                  />
                </span>
              </button>
            </h3>

            <div
              id={`faq-panel-${i}`}
              role="region"
              aria-labelledby={`faq-trigger-${i}`}
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-[480ms]",
                "ease-[cubic-bezier(0.22,1,0.36,1)]",
                expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
              )}
            >
              <div className="overflow-hidden">
                <p className="max-w-[62ch] pb-7 ps-12 text-[1rem] leading-[1.8] text-stone">
                  {item.a}
                </p>
              </div>
            </div>
          </Reveal>
        );
      })}
    </ul>
  );
}
