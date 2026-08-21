"use client";

import { cn } from "@/lib/utils";
import { Reveal } from "@/components/motion/reveal";
import { SplitHeadline } from "@/components/motion/split-headline";

/**
 * Section header.
 *
 * Eyebrow, a rule that draws itself in, then the title rising out of its mask.
 * Used everywhere so section openings share one rhythm; `align="wide"` splits
 * the title and the supporting copy into two columns for the broader editorial
 * sections.
 */
export function SectionHeading({
  eyebrow,
  title,
  body,
  align = "start",
  tone = "light",
  as = "h2",
  className,
  action,
}: {
  eyebrow?: string;
  title: string;
  body?: string;
  align?: "start" | "center" | "wide";
  tone?: "light" | "dark";
  as?: "h2" | "h3";
  className?: string;
  action?: React.ReactNode;
}) {
  const dark = tone === "dark";

  return (
    <div
      className={cn(
        align === "center" && "flex flex-col items-center text-center",
        align === "wide" && "grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:gap-20",
        className,
      )}
    >
      <div className={cn(align === "center" && "flex flex-col items-center")}>
        {eyebrow ? (
          <Reveal className="flex items-center gap-4">
            <span
              className={cn(
                "label-eyebrow",
                dark ? "text-brass-soft" : "text-brass",
              )}
            >
              {eyebrow}
            </span>
            <Reveal
              variant="rule"
              delay={140}
              as="span"
              className={cn(
                "block h-px w-14",
                dark ? "bg-line-dark" : "bg-line-strong",
              )}
            />
          </Reveal>
        ) : null}

        <SplitHeadline
          as={as}
          text={title}
          delay={120}
          step={48}
          className={cn(
            "font-display mt-5 text-title",
            align === "center" ? "max-w-[20ch]" : "max-w-[24ch]",
            dark ? "text-paper" : "text-ink",
          )}
        />
      </div>

      {body || action ? (
        <div
          className={cn(
            align === "wide" ? "" : "mt-5",
            align === "center" && "flex flex-col items-center",
          )}
        >
          {body ? (
            <Reveal delay={220}>
              <p
                className={cn(
                  "prose-editorial",
                  align === "center" && "text-center",
                  dark && "text-paper/60",
                )}
              >
                {body}
              </p>
            </Reveal>
          ) : null}

          {action ? (
            <Reveal delay={300} className="mt-7">
              {action}
            </Reveal>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
