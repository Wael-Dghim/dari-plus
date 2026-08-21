"use client";

import Image from "next/image";
import Link from "next/link";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/locale-provider";
import { Reveal } from "@/components/motion/reveal";
import { SplitHeadline } from "@/components/motion/split-headline";
import { Parallax } from "@/components/motion/parallax";
import { ButtonArrow } from "@/components/ui/button";

/**
 * Collection sections.
 *
 * Four full-bleed editorial panels, each with its own identity rather than a
 * repeated template: the layout alternates sides, one panel is set on ink, and
 * the index numerals change scale down the run. The rhythm is what stops the
 * homepage reading as a list.
 */
export function CollectionShowcase({ categories }: { categories: Category[] }) {
  const { dict } = useLocale();

  const featured = categories.slice(0, 4);

  return (
    <section className="py-[clamp(4rem,10vw,8rem)]">
      <div className="shell-gutter">
        <Reveal className="flex items-center gap-4">
          <span className="label-eyebrow text-brass">{dict.home.collectionsEyebrow}</span>
          <Reveal variant="rule" delay={140} as="span" className="block h-px w-14 bg-line-strong" />
        </Reveal>
        <SplitHeadline
          as="h2"
          text={dict.home.collectionsTitle}
          delay={120}
          step={46}
          className="font-display mt-6 max-w-[20ch] text-title text-ink"
        />
      </div>

      <div className="mt-16 flex flex-col lg:mt-24">
        {featured.map((category, index) => (
          <CollectionPanel
            key={category.id}
            category={category}
            index={index}
            flipped={index % 2 === 1}
            dark={index === 2}
          />
        ))}
      </div>
    </section>
  );
}

function CollectionPanel({
  category,
  index,
  flipped,
  dark,
}: {
  category: Category;
  index: number;
  flipped: boolean;
  dark: boolean;
}) {
  const { L, href, dict } = useLocale();

  return (
    <article
      className={cn(
        "group/panel relative",
        dark ? "texture-grain bg-ink text-paper" : "bg-paper",
      )}
    >
      <Link
        href={href(`/produits?categorie=${category.slug}`)}
        className={cn(
          "shell-gutter grid items-center gap-10 py-[clamp(3rem,7vw,6rem)]",
          "lg:grid-cols-2 lg:gap-20",
        )}
      >
        {/* --- Image ---------------------------------------------------- */}
        <Reveal
          variant="mask"
          className={cn("order-1", flipped ? "lg:order-2" : "lg:order-1")}
        >
          <Parallax amount={0.05} className="aspect-[5/4] w-full bg-canvas lg:aspect-4/3">
            <Image
              src={category.image}
              alt={L(category.name)}
              width={2400}
              height={1350}
              sizes="(min-width: 1024px) 50vw, 100vw"
              className={cn(
                "size-full object-cover",
                "transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                "group-hover/panel:scale-[1.04] motion-reduce:transition-none",
              )}
            />
          </Parallax>
        </Reveal>

        {/* --- Copy ----------------------------------------------------- */}
        <div
          className={cn(
            "order-2",
            flipped ? "lg:order-1" : "lg:order-2",
            // The copy column is inset from the image, never flush with it.
            flipped ? "lg:pe-[8%]" : "lg:ps-[8%]",
          )}
        >
          <Reveal className="flex items-baseline gap-5">
            <span
              className={cn(
                "numeral font-display leading-none",
                index === 0 ? "text-[3.5rem]" : index === 3 ? "text-[2rem]" : "text-[2.75rem]",
                dark ? "text-brass-soft/50" : "text-line-strong",
              )}
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <span
              className={cn("label-eyebrow", dark ? "text-brass-soft" : "text-brass")}
            >
              {L(category.name)}
            </span>
          </Reveal>

          <SplitHeadline
            as="h3"
            text={L(category.tagline)}
            delay={140}
            step={44}
            className={cn(
              "font-display mt-6 max-w-[18ch] text-display",
              dark ? "text-paper" : "text-ink",
            )}
          />

          <Reveal delay={240}>
            <p
              className={cn("prose-editorial mt-6", dark && "text-paper/60")}
            >
              {L(category.description)}
            </p>
          </Reveal>

          <Reveal delay={320} className="mt-8">
            <span
              className={cn(
                "group/btn label-eyebrow relative inline-flex items-center gap-3 pb-2",
                dark ? "text-paper" : "text-ink",
              )}
            >
              {dict.common.explore} — {L(category.name)}
              <ButtonArrow />
              <span
                className={cn(
                  "absolute inset-x-0 bottom-0 h-px origin-right bg-current transition-transform",
                  "duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] rtl:origin-left",
                  "group-hover/panel:origin-left group-hover/panel:scale-x-0 rtl:group-hover/panel:origin-right",
                )}
              />
            </span>
          </Reveal>
        </div>
      </Link>
    </article>
  );
}
