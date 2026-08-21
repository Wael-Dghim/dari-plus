"use client";

import Link from "next/link";
import { motion } from "motion/react";
import type { Locale } from "@/lib/types";
import { getDictionary } from "@/i18n";
import { EASE } from "@/lib/motion";
import { Button, ButtonArrow } from "@/components/ui/button";

/**
 * 404.
 *
 * The drawing is a plinth with the piece missing from it — the empty rectangle
 * assembles itself in outline, then the shadow of the object that should be
 * standing there fades in beneath. It states the idea ("this piece has gone")
 * without a broken-robot cliché, and it is the same drawn-line language used by
 * the empty cart and the order confirmation.
 *
 * Self-contained (its own locale prop, no context) so it can render from the
 * root not-found boundary, which sits outside the locale providers.
 */
export function NotFoundArt({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const prefix = `/${locale}`;

  return (
    <div className="shell-gutter flex min-h-[80svh] flex-col items-center justify-center py-32 text-center">
      <motion.svg
        width="220"
        height="200"
        viewBox="0 0 220 200"
        fill="none"
        aria-hidden="true"
        className="text-line-strong"
        initial="hidden"
        animate="visible"
      >
        {/* Plinth */}
        <motion.path
          d="M40 168 H180 L170 190 H50 Z"
          stroke="currentColor"
          strokeWidth="1"
          variants={{
            hidden: { pathLength: 0, opacity: 0 },
            visible: {
              pathLength: 1,
              opacity: 1,
              transition: { duration: 1.1, ease: EASE.outQuint },
            },
          }}
        />

        {/* The absent piece, dashed */}
        <motion.rect
          x="72"
          y="52"
          width="76"
          height="112"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="5 7"
          variants={{
            hidden: { pathLength: 0, opacity: 0 },
            visible: {
              pathLength: 1,
              opacity: 0.75,
              transition: { duration: 1.5, delay: 0.35, ease: EASE.outQuint },
            },
          }}
        />

        {/* Its shadow, still on the plinth */}
        <motion.ellipse
          cx="110"
          cy="168"
          rx="46"
          ry="7"
          fill="currentColor"
          variants={{
            hidden: { opacity: 0, scaleX: 0.6 },
            visible: {
              opacity: 0.16,
              scaleX: 1,
              transition: { duration: 1, delay: 1.1, ease: EASE.outQuint },
            },
          }}
          style={{ transformOrigin: "110px 168px" }}
        />

        <motion.text
          x="110"
          y="118"
          textAnchor="middle"
          className="numeral fill-current font-display"
          fontSize="30"
          variants={{
            hidden: { opacity: 0, y: 8 },
            visible: {
              opacity: 0.5,
              y: 0,
              transition: { duration: 0.8, delay: 1.3, ease: EASE.outQuint },
            },
          }}
        >
          404
        </motion.text>
      </motion.svg>

      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 1.4, ease: EASE.outQuint }}
        className="label-eyebrow mt-14 text-brass"
      >
        {dict.errors.notFoundCode}
      </motion.p>

      <motion.h1
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 1.52, ease: EASE.outQuint }}
        className="font-display mt-5 max-w-[16ch] text-display text-ink"
      >
        {dict.errors.notFoundTitle}
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 1.66, ease: EASE.outQuint }}
        className="prose-editorial mt-4 text-center"
      >
        {dict.errors.notFoundBody}
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 1.8, ease: EASE.outQuint }}
        className="mt-11 flex flex-wrap items-center justify-center gap-4"
      >
        <Button asChild size="lg">
          <Link href={`${prefix}/produits`}>
            {dict.home.heroCtaPrimary}
            <ButtonArrow />
          </Link>
        </Button>
        <Button asChild variant="link" size="inline">
          <Link href={prefix}>{dict.common.backHome}</Link>
        </Button>
      </motion.div>
    </div>
  );
}
