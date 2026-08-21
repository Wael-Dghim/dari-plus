"use client";

import Image from "next/image";
import Link from "next/link";
import { useLocale } from "@/components/providers/locale-provider";
import { Button, ButtonArrow } from "@/components/ui/button";
import { Reveal } from "@/components/motion/reveal";
import { SplitHeadline } from "@/components/motion/split-headline";
import { Parallax } from "@/components/motion/parallax";

/**
 * Brand statement.
 *
 * An asymmetric two-column composition — the image column is offset downwards
 * and drifts on scroll, so the section reads as a spread rather than a row.
 * The counters below are the only numerals on the homepage and are deliberately
 * plain: no animated count-up, which would undercut the tone.
 */
export function Manifesto() {
  const { dict, href } = useLocale();

  const stats = [
    { value: "12", label: dict.home.statPieces },
    { value: "8", label: dict.home.statMaterials },
    { value: "5", label: dict.home.statYears },
    { value: "1", label: dict.home.statAtelier },
  ];

  return (
    <section className="shell-gutter py-[clamp(5rem,12vw,10rem)]">
      <div className="grid gap-14 lg:grid-cols-[1fr_1.05fr] lg:gap-24">
        {/* --- Copy ----------------------------------------------------- */}
        <div className="lg:pt-16">
          <Reveal className="flex items-center gap-4">
            <span className="label-eyebrow text-brass">{dict.home.manifestoEyebrow}</span>
            <Reveal variant="rule" delay={140} as="span" className="block h-px w-14 bg-line-strong" />
          </Reveal>

          <SplitHeadline
            as="h2"
            text={dict.home.manifestoTitle}
            delay={120}
            step={46}
            className="font-display mt-6 max-w-[18ch] text-title text-ink"
          />

          <Reveal delay={240}>
            <p className="prose-editorial mt-7">{dict.home.manifestoBody}</p>
          </Reveal>

          <Reveal delay={320} className="mt-9">
            <Button asChild variant="outline">
              <Link href={href("/savoir-faire")}>
                {dict.home.manifestoCta}
                <ButtonArrow />
              </Link>
            </Button>
          </Reveal>

          {/* --- Counters --------------------------------------------- */}
          <div className="mt-16 grid grid-cols-2 gap-x-8 gap-y-10 border-t border-line pt-10 sm:grid-cols-4">
            {stats.map((stat, i) => (
              <Reveal key={stat.label} index={i}>
                <p className="numeral font-display text-[2.75rem] leading-none text-ink">
                  {stat.value}
                </p>
                <p className="mt-2.5 text-[0.8125rem] leading-snug text-mist">
                  {stat.label}
                </p>
              </Reveal>
            ))}
          </div>
        </div>

        {/* --- Imagery -------------------------------------------------- */}
        <div className="relative">
          <Reveal variant="mask">
            <Parallax amount={0.06} className="aspect-4/5 w-full bg-canvas">
              <Image
                src="/images/editorial/atelier-craft.svg"
                alt=""
                width={2400}
                height={1350}
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="size-full object-cover"
              />
            </Parallax>
          </Reveal>

          {/* Offset detail plate, overlapping the main image. */}
          <Reveal
            variant="mask"
            delay={220}
            className="absolute -bottom-10 w-[46%] max-w-[16rem] ltr:-start-6 rtl:-end-6 lg:-bottom-14"
          >
            <div className="aspect-square bg-canvas shadow-[0_24px_60px_rgba(22,19,15,0.14)]">
              <Image
                src="/images/materials/chene.svg"
                alt=""
                width={1200}
                height={1200}
                sizes="(min-width: 1024px) 20vw, 45vw"
                className="size-full object-cover"
              />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
