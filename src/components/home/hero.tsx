"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/locale-provider";
import { Button, ButtonArrow } from "@/components/ui/button";
import { SplitHeadline } from "@/components/motion/split-headline";

/**
 * Homepage hero.
 *
 * The entrance is choreographed rather than simultaneous: the image uncovers
 * itself from the bottom edge over 1.4s while slowly settling out of a 6% zoom,
 * then the eyebrow, headline, body and buttons arrive in that order. Total
 * choreography runs about 2s — long enough to feel composed, short enough that
 * the CTA is reachable before anyone reaches for the scroll wheel.
 *
 * The image is `priority` and its scale-settle is the only continuous motion on
 * the page, so this remains a cheap LCP.
 */
export function Hero() {
  const { dict, href } = useLocale();

  return (
    <section className="relative min-h-[100svh] overflow-hidden bg-ink text-paper">
      {/* --- Image ------------------------------------------------------- */}
      <motion.div
        className="absolute inset-0"
        initial={{ clipPath: "inset(0 0 100% 0)" }}
        animate={{ clipPath: "inset(0 0 0% 0)" }}
        transition={{ duration: 1.4, ease: EASE.outExpo }}
      >
        <motion.div
          className="absolute inset-0"
          initial={{ scale: 1.06 }}
          animate={{ scale: 1 }}
          transition={{ duration: 2.4, ease: EASE.outQuint }}
        >
          <Image
            src="/images/editorial/hero-primary.svg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        </motion.div>

        {/* Legibility scrim, weighted to the text side. */}
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0",
            "bg-[linear-gradient(to_top,rgba(22,19,15,0.72)_0%,rgba(22,19,15,0.34)_42%,rgba(22,19,15,0.12)_70%,rgba(22,19,15,0.28)_100%)]",
          )}
        />
      </motion.div>

      {/* --- Copy -------------------------------------------------------- */}
      <div className="on-ink relative flex min-h-[100svh] flex-col justify-end">
        <div className="shell-gutter pb-[clamp(4rem,10vh,8rem)] pt-32">
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.9, ease: EASE.outQuint }}
            className="label-eyebrow text-brass-soft"
          >
            {dict.home.heroEyebrow}
          </motion.p>

          <SplitHeadline
            text={dict.home.heroTitle}
            delay={1050}
            step={70}
            className="font-display mt-6 max-w-[16ch] text-hero text-paper"
          />

          <div className="mt-8 flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 1.55, ease: EASE.outQuint }}
              className="prose-editorial max-w-[46ch] text-paper/70"
            >
              {dict.home.heroBody}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 1.78, ease: EASE.outQuint }}
              className="flex flex-wrap items-center gap-4"
            >
              <Button asChild variant="inverse" size="lg">
                <Link href={href("/produits")}>
                  {dict.home.heroCtaPrimary}
                  <ButtonArrow />
                </Link>
              </Button>
              <Button
                asChild
                variant="link"
                size="inline"
                className="text-paper/80 hover:text-paper"
              >
                <Link href={href("/demande-devis")}>{dict.home.heroCtaSecondary}</Link>
              </Button>
            </motion.div>
          </div>
        </div>

        {/* --- Scroll cue ------------------------------------------------- */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 2.1 }}
          className="pointer-events-none absolute bottom-8 end-[var(--spacing-gutter)] hidden items-center gap-3 lg:flex"
        >
          <span className="label-eyebrow text-paper/45">{dict.home.scrollHint}</span>
          <span className="relative block h-10 w-px overflow-hidden bg-paper/20">
            <motion.span
              className="absolute inset-x-0 top-0 h-3 bg-brass-soft"
              animate={{ y: [-12, 40] }}
              transition={{
                duration: 2.2,
                repeat: Infinity,
                ease: EASE.inOut,
                repeatDelay: 0.3,
              }}
            />
          </span>
        </motion.div>
      </div>
    </section>
  );
}
