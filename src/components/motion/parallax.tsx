"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Very restrained parallax: the child drifts by a few percent of its own height
 * as the section crosses the viewport.
 *
 * Implemented with a rAF-throttled scroll listener writing a CSS variable, so
 * the work per frame is one `getBoundingClientRect` and one style write, and
 * the transform itself stays on the compositor. Disabled outright under
 * `prefers-reduced-motion` — parallax is the effect most likely to make motion-
 * sensitive people feel unwell, so it is switched off rather than shortened.
 */
export function Parallax({
  children,
  className,
  /** Total travel as a fraction of element height. 0.08 = 8%, which is plenty. */
  amount = 0.08,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  amount?: number;
  as?: "div" | "figure" | "section";
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;

    let frame = 0;
    let visible = false;

    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const viewport = window.innerHeight || 1;

      // −1 when the element is just below the fold, +1 when just above it.
      const progress = (rect.top + rect.height / 2 - viewport / 2) / (viewport / 2 + rect.height / 2);
      const clamped = Math.max(-1, Math.min(1, progress));

      el.style.setProperty("--parallax", `${(clamped * amount * 100).toFixed(2)}%`);
    };

    const onScroll = () => {
      if (!visible || frame) return;
      frame = requestAnimationFrame(update);
    };

    // Only listen while the section is actually on screen.
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) update();
      },
      { rootMargin: "20% 0px" },
    );

    io.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [amount]);

  return (
    <Tag ref={ref as never} className={cn("overflow-hidden", className)}>
      <div
        className="h-full w-full will-change-transform"
        // Scaled up by exactly the travel distance on each side, so the drift
        // can never expose an empty edge inside the overflow-hidden frame.
        style={{
          transform: `translate3d(0, var(--parallax, 0%), 0) scale(${1 + amount * 2})`,
        }}
      >
        {children}
      </div>
    </Tag>
  );
}
