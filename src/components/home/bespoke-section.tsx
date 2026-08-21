"use client";

import Image from "next/image";
import Link from "next/link";
import { useLocale } from "@/components/providers/locale-provider";
import { Button, ButtonArrow } from "@/components/ui/button";
import { Reveal } from "@/components/motion/reveal";
import { SplitHeadline } from "@/components/motion/split-headline";
import { Parallax } from "@/components/motion/parallax";
import { cn } from "@/lib/utils";

/**
 * The bespoke pitch, and the site's clearest statement of the two purchase
 * paths. The three steps are numbered and connected by a rule that draws itself
 * across as the section enters — the process reads as a sequence, not a list of
 * features.
 */
export function BespokeSection() {
  const { dict, href } = useLocale();

  const steps = [
    { title: dict.home.bespokeStep1, body: dict.home.bespokeStep1Body },
    { title: dict.home.bespokeStep2, body: dict.home.bespokeStep2Body },
    { title: dict.home.bespokeStep3, body: dict.home.bespokeStep3Body },
  ];

  return (
    <section className="relative overflow-hidden bg-canvas">
      <div className="shell-gutter py-[clamp(5rem,12vw,10rem)]">
        <div className="grid gap-14 lg:grid-cols-[1fr_1fr] lg:gap-20">
          {/* --- Image ---------------------------------------------------- */}
          <Reveal variant="mask" className="lg:order-2">
            <Parallax amount={0.07} className="aspect-4/5 w-full bg-paper lg:aspect-square">
              <Image
                src="/images/editorial/bespoke.svg"
                alt=""
                width={2400}
                height={1350}
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="size-full object-cover"
              />
            </Parallax>
          </Reveal>

          {/* --- Copy ----------------------------------------------------- */}
          <div className="lg:order-1 lg:pt-8">
            <Reveal className="flex items-center gap-4">
              <span className="label-eyebrow text-brass">{dict.home.bespokeEyebrow}</span>
              <Reveal
                variant="rule"
                delay={140}
                as="span"
                className="block h-px w-14 bg-line-strong"
              />
            </Reveal>

            <SplitHeadline
              as="h2"
              text={dict.home.bespokeTitle}
              delay={120}
              step={50}
              className="font-display mt-6 max-w-[14ch] text-display text-ink"
            />

            <Reveal delay={240}>
              <p className="prose-editorial mt-7">{dict.home.bespokeBody}</p>
            </Reveal>

            {/* --- Steps ------------------------------------------------- */}
            <ol className="relative mt-12 flex flex-col gap-9">
              {/* The connecting rule, drawn top-to-bottom as it enters. The
                  "mask" variant is a clip-path inset from the bottom, which is
                  already a vertical wipe — the "rule" variant scales on X and
                  would do nothing to a 1px-wide line. */}
              <Reveal
                as="span"
                variant="mask"
                delay={200}
                className={cn(
                  "absolute top-2 bottom-8 w-px bg-line-strong",
                  "ltr:start-[0.9rem] rtl:end-[0.9rem]",
                )}
              />

              {steps.map((step, i) => (
                <Reveal as="li" key={step.title} index={i} className="relative flex gap-6">
                  <span
                    className={cn(
                      "numeral relative z-10 flex size-[1.8rem] shrink-0 items-center justify-center",
                      "rounded-full border border-line-strong bg-canvas text-[0.75rem] text-stone",
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className="pt-0.5">
                    <span className="block text-[1.0625rem] text-ink">{step.title}</span>
                    <span className="mt-1.5 block text-[0.9375rem] leading-relaxed text-stone">
                      {step.body}
                    </span>
                  </span>
                </Reveal>
              ))}
            </ol>

            <Reveal delay={300} className="mt-12">
              <Button asChild size="lg">
                <Link href={href("/demande-devis")}>
                  {dict.home.bespokeCta}
                  <ButtonArrow />
                </Link>
              </Button>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * The two purchase paths, stated plainly side by side. This is the clearest
 * place on the site where the standard/bespoke distinction is made, so it uses
 * no imagery at all — just two columns of type separated by a rule.
 */
export function TwoPaths() {
  const { dict, href } = useLocale();

  const paths = [
    {
      title: dict.home.twoPathsStandardTitle,
      body: dict.home.twoPathsStandardBody,
      cta: dict.home.twoPathsStandardCta,
      to: href("/produits"),
      variant: "solid" as const,
    },
    {
      title: dict.home.twoPathsCustomTitle,
      body: dict.home.twoPathsCustomBody,
      cta: dict.home.twoPathsCustomCta,
      to: href("/demande-devis"),
      variant: "outline" as const,
    },
  ];

  return (
    <section className="shell-gutter py-[clamp(4rem,9vw,7rem)]">
      <Reveal>
        <span className="label-eyebrow text-brass">{dict.home.twoPathsEyebrow}</span>
      </Reveal>

      <div className="mt-10 grid gap-px border border-line bg-line sm:grid-cols-2">
        {paths.map((path, i) => (
          <Reveal
            key={path.title}
            index={i}
            className="flex flex-col bg-paper p-8 lg:p-12"
          >
            <h3 className="font-display text-heading text-ink">{path.title}</h3>
            <p className="prose-editorial mt-4 flex-1">{path.body}</p>
            <div className="mt-8">
              <Button asChild variant={path.variant}>
                <Link href={path.to}>
                  {path.cta}
                  <ButtonArrow />
                </Link>
              </Button>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
