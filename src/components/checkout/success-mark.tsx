"use client";

import { motion } from "motion/react";
import { EASE } from "@/lib/motion";

/**
 * Order confirmation mark.
 *
 * The ring draws itself, then the tick. Deliberately slower and quieter than a
 * typical success animation — no bounce, no confetti — because the tone at the
 * end of a four-figure furniture purchase should be reassurance, not applause.
 */
export function SuccessMark() {
  return (
    <svg width="84" height="84" viewBox="0 0 84 84" fill="none" aria-hidden="true" className="text-brass">
      <motion.circle
        cx="42"
        cy="42"
        r="40"
        stroke="currentColor"
        strokeWidth="1"
        initial={{ pathLength: 0, opacity: 0.4 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 1.2, ease: EASE.outQuint }}
        style={{ rotate: -90, transformOrigin: "center" }}
      />
      <motion.path
        d="M26 43.5 L37 54.5 L59 29"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="square"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.75, delay: 0.55, ease: EASE.outQuint }}
      />
    </svg>
  );
}
