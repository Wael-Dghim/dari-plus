"use client";

import Link from "next/link";
import { useEffect } from "react";
import { motion } from "motion/react";
import { EASE } from "@/lib/motion";
import { useLocale } from "@/components/providers/locale-provider";
import { Button, ButtonArrow } from "@/components/ui/button";

/**
 * Route error boundary.
 *
 * The customer sees a branded, calm page and two ways forward. The technical
 * detail goes to the console and (in production) to whatever monitoring is
 * wired up — never onto the screen. `digest` is the only identifier shown, and
 * only so support can correlate a report with a server log.
 */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { dict } = useLocale();

  useEffect(() => {
    // TODO(observability): forward to Sentry/equivalent when configured.
    console.error("[dari] route error", error);
  }, [error]);

  return (
    <div className="shell-gutter flex min-h-[70svh] flex-col items-center justify-center py-32 text-center">
      <motion.svg
        width="120"
        height="120"
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden="true"
        className="text-line-strong"
      >
        <motion.path
          d="M20 92 L60 22 L100 92 Z"
          stroke="currentColor"
          strokeWidth="1"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.2, ease: EASE.outQuint }}
        />
        <motion.path
          d="M60 50 V70"
          stroke="currentColor"
          strokeWidth="1.4"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.4, delay: 0.9, ease: EASE.outQuint }}
        />
        <motion.circle
          cx="60"
          cy="79"
          r="1.6"
          fill="currentColor"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3, delay: 1.2 }}
        />
      </motion.svg>

      <motion.h1
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.4, ease: EASE.outQuint }}
        className="font-display mt-10 max-w-[18ch] text-title text-ink"
      >
        {dict.errors.genericTitle}
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.55, ease: EASE.outQuint }}
        className="prose-editorial mt-4 text-center"
      >
        {dict.errors.genericBody}
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.7, ease: EASE.outQuint }}
        className="mt-10 flex flex-wrap items-center justify-center gap-4"
      >
        <Button onClick={reset} size="lg">
          {dict.common.retry}
          <ButtonArrow />
        </Button>
        <Button asChild variant="link" size="inline">
          <Link href="/">{dict.common.backHome}</Link>
        </Button>
      </motion.div>

      {error.digest ? (
        <p className="numeral mt-10 text-[0.75rem] text-mist/70">{error.digest}</p>
      ) : null}
    </div>
  );
}
