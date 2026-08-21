"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Headline reveal: each word rises out of a clipping mask, one after the next.
 *
 * Splitting is by *word*, never by character — Arabic is cursive, and slicing a
 * word into letters breaks the joining forms and turns a headline into
 * nonsense. Words lay out inline and wrap naturally; the mask is per word, so
 * the effect survives any line-break position and any locale.
 *
 * The full string stays available to assistive technology through `aria-label`
 * while the animated spans are hidden from it, so the effect costs nothing in
 * accessibility.
 */
export function SplitHeadline({
  text,
  className,
  delay = 0,
  step = 55,
  as: Tag = "h1",
}: {
  text: string;
  className?: string;
  /** ms before the first word moves. */
  delay?: number;
  /** ms between words. */
  step?: number;
  as?: "h1" | "h2" | "h3" | "p" | "span";
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Already on screen at mount — show without waiting for the observer's
    // first asynchronous callback.
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      setShown(true);
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }

    // `threshold: 0`, deliberately: a ratio threshold is a fraction of the
    // element's own area, and a display headline can be taller than the
    // viewport — in which case a value like 0.2 is unreachable and the words
    // never arrive.
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0 },
    );

    io.observe(el);
    return () => io.disconnect();
  }, []);

  const words = text.split(" ");

  return (
    <Tag ref={ref as never} className={cn(className)} aria-label={text}>
      {words.map((word, i) => (
        <span key={`${word}-${i}`} aria-hidden="true">
          <span className="inline-block overflow-hidden align-bottom [margin-block:-0.14em] [padding-block:0.14em]">
            <span
              className={cn(
                "inline-block will-change-transform",
                "transition-[transform,opacity] duration-[1100ms] ease-[cubic-bezier(0.16,1,0.3,1)]",
                "motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none",
                shown ? "translate-y-0 opacity-100" : "translate-y-[125%] opacity-0",
              )}
              style={{ transitionDelay: `${delay + i * step}ms` }}
            >
              {word}
            </span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </Tag>
  );
}
