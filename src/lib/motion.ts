import type { Transition, Variants } from "motion/react";

/**
 * The motion system.
 *
 * Three speeds and four curves, used everywhere. Components import from here
 * rather than inventing timings, which is what keeps a dozen different
 * animations feeling like one hand made them.
 *
 *   fast   (0.2s)  micro-interactions — hover, press, swatch state
 *   medium (0.48s) component transitions — drawers, panels, steps
 *   slow   (0.9s)  editorial — imagery, headlines, section entrances
 *
 * Mirrors the CSS custom properties in globals.css; keep the two in step.
 */

export const DURATION = {
  fast: 0.2,
  medium: 0.48,
  slow: 0.9,
} as const;

export const EASE = {
  /** Default. Decisive start, long quiet settle — reads as weight. */
  outQuint: [0.22, 1, 0.36, 1],
  /** Sharper arrival, for elements entering from off-screen. */
  outExpo: [0.16, 1, 0.3, 1],
  /** Symmetric, for things that move and come back (drawers, toggles). */
  inOut: [0.65, 0, 0.35, 1],
  /** Heavy, material — used for the cart drawer and full-screen overlays. */
  material: [0.32, 0.72, 0, 1],
} as const;

export const transitions = {
  fast: { duration: DURATION.fast, ease: EASE.outQuint },
  medium: { duration: DURATION.medium, ease: EASE.outQuint },
  slow: { duration: DURATION.slow, ease: EASE.outQuint },
  drawer: { duration: 0.56, ease: EASE.material },
  image: { duration: 0.72, ease: EASE.outExpo },
} satisfies Record<string, Transition>;

/* ==========================================================================
   Shared variants
   ========================================================================== */

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: transitions.slow },
  exit: { opacity: 0, y: -12, transition: transitions.fast },
};

export const fade: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: transitions.medium },
  exit: { opacity: 0, transition: transitions.fast },
};

/** Crossfade with a whisper of scale — used for gallery and variant imagery. */
export const imageSwap: Variants = {
  hidden: { opacity: 0, scale: 1.03 },
  visible: { opacity: 1, scale: 1, transition: transitions.image },
  exit: { opacity: 0, scale: 0.995, transition: { duration: 0.4, ease: EASE.outQuint } },
};

/**
 * Wizard step transition. `custom` carries the travel direction already
 * multiplied by the locale's flow, so steps advance rightwards in French and
 * leftwards in Arabic without the caller thinking about it.
 */
export const stepSlide: Variants = {
  hidden: (dx: number) => ({ opacity: 0, x: dx * 36 }),
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.52, ease: EASE.outQuint },
  },
  exit: (dx: number) => ({
    opacity: 0,
    x: dx * -28,
    transition: { duration: 0.3, ease: EASE.inOut },
  }),
};

/** Parent that releases children one after another. */
export function stagger(delayChildren = 0, staggerChildren = 0.07): Variants {
  return {
    hidden: {},
    visible: { transition: { delayChildren, staggerChildren } },
  };
}

/* ==========================================================================
   Reveal timing
   ========================================================================== */

/** Stagger delay in ms for CSS-driven reveals, capped so long lists stay brisk. */
export function revealDelay(index: number, step = 70, max = 420): number {
  return Math.min(index * step, max);
}
