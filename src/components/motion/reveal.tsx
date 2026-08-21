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
 * Reduced motion is handled in CSS: the reveal resolves to its final state, so
 * content is never withheld from anyone.
 */

let observer: IntersectionObserver | null = null;

function getObserver(): IntersectionObserver | null {
  if (typeof window === "undefined") return null;
  if (observer) return observer;

  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;

        // Reveals are one-way: content that has been seen stays visible.
        for (const key of ["reveal", "revealMask", "revealRule"] as const) {
          if (el.dataset[key] !== undefined) el.dataset[key] = "in";
        }
        observer?.unobserve(el);
      }
    },
    // Fires slightly before the element reaches the fold, so the motion is
    // already underway by the time it is properly in view.
    { rootMargin: "0px 0px -12% 0px", threshold: 0.12 },
  );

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
    if (!io) {
      // No observer support: show everything rather than hide it.
      for (const key of ["reveal", "revealMask", "revealRule"] as const) {
        if (el.dataset[key] !== undefined) el.dataset[key] = "in";
      }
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
 * Children are cloned with an incrementing `index`.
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
