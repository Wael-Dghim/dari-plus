"use client";

import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Material } from "@/lib/types";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/locale-provider";
import { Reveal } from "@/components/motion/reveal";
import { SplitHeadline } from "@/components/motion/split-headline";

/**
 * Material storytelling.
 *
 * An index of materials on one side, a large sample on the other. Moving
 * through the list crossfades the sample and swaps the description — the
 * section is browsable by hover on a pointer device and by tap on touch, with
 * arrow-key support because it behaves as a single-select list.
 *
 * Set on ink: material photography reads better against a dark ground, and it
 * gives the homepage a tonal break between two light sections.
 */
export function MaterialsSection({ materials }: { materials: Material[] }) {
  const { dict, L } = useLocale();
  const [active, setActive] = useState(0);

  const current = materials[active];
  if (!current) return null;

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      setActive((i) => (i + 1) % materials.length);
    }
    if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      setActive((i) => (i - 1 + materials.length) % materials.length);
    }
  };

  return (
    <section className="texture-grain bg-ink text-paper">
      <div className="on-ink shell-gutter py-[clamp(5rem,12vw,10rem)]">
        <Reveal className="flex items-center gap-4">
          <span className="label-eyebrow text-brass-soft">{dict.home.materialEyebrow}</span>
          <Reveal variant="rule" delay={140} as="span" className="block h-px w-14 bg-line-dark" />
        </Reveal>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:gap-20">
          <SplitHeadline
            as="h2"
            text={dict.home.materialTitle}
            delay={120}
            step={48}
            className="font-display max-w-[16ch] text-title text-paper"
          />
          <Reveal delay={220}>
            <p className="prose-editorial text-paper/60">{dict.home.materialBody}</p>
          </Reveal>
        </div>

        <div className="mt-16 grid gap-12 lg:mt-24 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
          {/* --- Sample ------------------------------------------------- */}
          <Reveal variant="mask" className="relative order-2 lg:order-1">
            <div className="relative aspect-4/5 overflow-hidden bg-graphite">
              <AnimatePresence mode="sync">
                <motion.div
                  key={current.id}
                  initial={{ opacity: 0, scale: 1.05 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.75, ease: EASE.outExpo }}
                  className="absolute inset-0"
                >
                  <Image
                    src={current.image}
                    alt={L(current.name)}
                    fill
                    sizes="(min-width: 1024px) 45vw, 100vw"
                    className="object-cover"
                  />
                </motion.div>
              </AnimatePresence>

              {/* Caption plate, anchored to the lower edge. */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 to-transparent p-7 pt-16">
                <AnimatePresence mode="wait">
                  <motion.p
                    key={current.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.42, ease: EASE.outQuint }}
                    className="font-display text-3xl text-paper"
                  >
                    {L(current.name)}
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>
          </Reveal>

          {/* --- Index --------------------------------------------------- */}
          <div className="order-1 lg:order-2">
            <ul
              role="listbox"
              aria-label={dict.home.materialEyebrow}
              tabIndex={0}
              onKeyDown={onKeyDown}
              className="border-t border-line-dark focus-visible:outline-1.5"
            >
              {materials.map((material, i) => (
                <Reveal as="li" key={material.id} index={i} className="border-b border-line-dark">
                  <button
                    type="button"
                    role="option"
                    aria-selected={i === active}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onClick={() => setActive(i)}
                    className="group/mat flex w-full items-baseline gap-5 py-5 text-start"
                  >
                    <span
                      className={cn(
                        "numeral text-[0.75rem] transition-colors duration-300",
                        i === active ? "text-brass-soft" : "text-mist/60",
                      )}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>

                    <span className="flex-1">
                      <span
                        className={cn(
                          "block font-display text-[1.75rem] leading-tight transition-[color,transform] duration-[420ms]",
                          "ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                          i === active
                            ? "translate-x-2 text-paper rtl:-translate-x-2"
                            : "text-paper/45",
                        )}
                      >
                        {L(material.name)}
                      </span>

                      {/* The description expands only for the active row, so
                          the index stays scannable. */}
                      <span
                        className={cn(
                          "grid transition-[grid-template-rows,opacity] duration-[480ms]",
                          "ease-[cubic-bezier(0.22,1,0.36,1)]",
                          i === active
                            ? "grid-rows-[1fr] opacity-100"
                            : "grid-rows-[0fr] opacity-0",
                        )}
                      >
                        <span className="overflow-hidden">
                          <span className="block max-w-[46ch] pt-3 text-[0.9375rem] leading-relaxed text-paper/55">
                            {L(material.description)}
                          </span>
                        </span>
                      </span>
                    </span>
                  </button>
                </Reveal>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
