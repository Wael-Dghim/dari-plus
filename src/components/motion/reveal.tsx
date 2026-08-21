"use client";

import {
  createElement,
  useEffect,
  useRef,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import { revealDelay } from "@/lib/motion";

/**
 * Scroll reveals, driven by CSS transitions rather than a JS animation loop.
 *
 * A single shared IntersectionObserver flips a data attribute; the transition
 * itself lives in globals.css and runs on the compositor. A page with sixty
 * revealing elements therefore costs sixty attribute writes, not sixty
 * animation subscriptions — which is what keeps the editorial pages smooth on a
 * mid-range phone.
 *
 * The governing rule: **content must never be able to stay hidden.** The
 * animation is decoration; the content is the point. There are four independent
 * ways an element ends up visible here — a synchronous in-viewport check at
 * mount, the observer, a global failsafe if the observer never fires at all,
 * and CSS overrides for reduced-motion and no-JS. Any one of them is enough.
 */

const REVEAL_KEYS = ["reveal", "revealMask", "revealRule"] as const;

/** Flips every reveal attribute an element carries to its visible state. */
function show(el: HTMLElement): void {
  // Reveals are one-way: content that has been seen stays visible.
  for (const key of REVEAL_KEYS) {
    if (el.dataset[key] !== undefined) el.dataset[key] = "in";
  }
}

/** Reveals everything currently in the document, ignoring scroll position. */
function showAll(): void {
  const nodes = document.querySelectorAll<HTMLElement>(
    "[data-reveal],[data-reveal-mask],[data-reveal-rule]",
  );
  for (const el of nodes) show(el);
}

let observer: IntersectionObserver | null = null;
/** True once the observer has delivered at least one intersecting entry. */
let observerFired = false;
/** Set when the observer cannot be constructed at all. */
let observerUnavailable = false;
let failsafeScheduled = false;

/**
 * If the observer has not fired once within a few seconds of the first mount,
 * treat it as broken and reveal the whole page. Checking that it fired *at all*
 * — rather than per element — means a working observer keeps its animation on
 * long pages, while a broken one can never leave content stranded.
 */
function scheduleGlobalFailsafe(): void {
  if (failsafeScheduled) return;
  failsafeScheduled = true;

  window.setTimeout(() => {
    if (observerFired) return;
    observerUnavailable = true;
    showAll();
  }, 3000);
}

function getObserver(): IntersectionObserver | null {
  if (typeof window === "undefined") return null;
  if (observer) return observer;
  if (observerUnavailable) return null;

  if (typeof IntersectionObserver === "undefined") {
    observerUnavailable = true;
    return null;
  }

  try {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observerFired = true;
          show(entry.target as HTMLElement);
          observer?.unobserve(entry.target);
        }
      },
      /**
       * `threshold: 0` — any sliver of the element counts.
       *
       * A ratio threshold is a trap here: it is a fraction of the *element's*
       * area, so an element taller than the viewport can never reach a value
       * like 0.12, and a short one sitting inside a negative rootMargin may not
       * either. Either case leaves content permanently at opacity 0.
       *
       * The margin is in pixels rather than a percentage for the same reason —
       * predictable, and not resolved against a root whose height changes as
       * the mobile URL bar collapses.
       */
      { rootMargin: "0px 0px -64px 0px", threshold: 0 },
    );
  } catch {
    observerUnavailable = true;
    return null;
  }

  return observer;
}

export type RevealVariant = "fade" | "mask" | "rule";

interface RevealProps {
  children?: ReactNode;
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
  /** Stagger position within a group; ignored when `delay` is given. */
  index?: number;
  /** Explicit delay in ms. */
  delay?: number;
  /** Travel distance in px for the default fade-up. */
  distance?: number;
  variant?: RevealVariant;
  id?: string;
}

export function Reveal({
  children,
  as = "div",
  className,
  style,
  index,
  delay,
  distance,
  variant = "fade",
  id,
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const io = getObserver();

    // No observer available: show immediately. Hiding content behind a
    // capability the browser lacks is never the right trade.
    if (!io) {
      show(el);
      return;
    }

    scheduleGlobalFailsafe();

    /**
     * Synchronous first pass. The observer's initial callback is asynchronous,
     * so anything already on screen at mount would otherwise sit blank until it
     * arrives — and on a fast connection that gap is visible.
     */
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      show(el);
      return;
    }

    io.observe(el);
    return () => io.unobserve(el);
  }, []);

  const ms = delay ?? (index !== undefined ? revealDelay(index) : 0);

  // Each variant owns its own attribute so the mask reveal isn't also fading —
  // combining the two reads as hesitant rather than deliberate.
  const dataProps: Record<string, string> =
    variant === "mask"
      ? { "data-reveal-mask": "out" }
      : variant === "rule"
        ? { "data-reveal-rule": "out" }
        : { "data-reveal": "out" };

  return createElement(
    as,
    {
      ref,
      id,
      className: cn(className),
      style: {
        ...style,
        ["--reveal-delay" as string]: `${ms}ms`,
        ...(distance !== undefined ? { ["--reveal-y" as string]: `${distance}px` } : {}),
      } as CSSProperties,
      ...dataProps,
    },
    children,
  );
}

/**
 * Convenience wrapper for a run of siblings that should cascade.
 * Children are cloned with an incrementing delay.
 */
export function RevealGroup({
  children,
  className,
  as = "div",
  step = 70,
  start = 0,
}: {
  children: ReactNode[];
  className?: string;
  as?: ElementType;
  step?: number;
  start?: number;
}) {
  return createElement(
    as,
    { className },
    children.map((child, i) => (
      <Reveal key={i} delay={start + i * step}>
        {child}
      </Reveal>
    )),
  );
}
