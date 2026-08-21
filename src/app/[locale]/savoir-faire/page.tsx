import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getDictionary, ogLocale, pick, resolveLocale } from "@/i18n";
import { getMaterials } from "@/server/catalog";
import { Reveal } from "@/components/motion/reveal";
import { SplitHeadline } from "@/components/motion/split-headline";
import { Parallax } from "@/components/motion/parallax";
import { Button, ButtonArrow } from "@/components/ui/button";
import { FaqAccordion } from "@/components/craft/faq-accordion";
import { Locations } from "@/components/craft/locations";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);

  return {
    title: dict.meta.craftTitle,
    description: dict.meta.craftDescription,
    alternates: {
      canonical: `/${locale}/savoir-faire`,
      languages: {
        "fr-TN": "/fr/savoir-faire",
        "ar-TN": "/ar/savoir-faire",
      },
    },
    openGraph: {
      type: "article",
      title: dict.meta.craftTitle,
      description: dict.meta.craftDescription,
      locale: ogLocale(locale),
    },
  };
}

export default async function CraftPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);
  const materials = await getMaterials();

  const process = [
    { title: dict.craft.process1, body: dict.craft.process1Body },
    { title: dict.craft.process2, body: dict.craft.process2Body },
    { title: dict.craft.process3, body: dict.craft.process3Body },
    { title: dict.craft.process4, body: dict.craft.process4Body },
  ];

  /** FAQ structured data — same five questions the accordion renders. */
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      [dict.faq.q1, dict.faq.a1],
      [dict.faq.q2, dict.faq.a2],
      [dict.faq.q3, dict.faq.a3],
      [dict.faq.q4, dict.faq.a4],
      [dict.faq.q5, dict.faq.a5],
    ].map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* --- Header ------------------------------------------------------- */}
      <header className="shell-gutter pt-32 lg:pt-44">
        <Reveal className="flex items-center gap-4">
          <span className="label-eyebrow text-brass">{dict.craft.eyebrow}</span>
          <Reveal variant="rule" delay={140} as="span" className="block h-px w-14 bg-line-strong" />
        </Reveal>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:gap-20">
          <SplitHeadline
            as="h1"
            text={dict.craft.title}
            delay={100}
            step={60}
            className="font-display text-display text-ink"
          />
          <Reveal delay={220}>
            <p className="prose-editorial">{dict.craft.intro}</p>
          </Reveal>
        </div>
      </header>

      {/* --- Hero image ---------------------------------------------------- */}
      <Reveal variant="mask" className="shell-gutter mt-14 lg:mt-20">
        <Parallax amount={0.06} className="aspect-[21/9] w-full bg-canvas">
          <Image
            src="/images/editorial/atelier-craft.svg"
            alt={dict.craft.title}
            width={2400}
            height={1350}
            priority
            sizes="100vw"
            className="size-full object-cover"
          />
        </Parallax>
      </Reveal>

      {/* --- Process ------------------------------------------------------- */}
      <section id="processus" className="shell-gutter scroll-mt-28 py-[clamp(4rem,10vw,8rem)]">
        <Reveal>
          <h2 className="label-eyebrow text-brass">{dict.craft.processTitle}</h2>
        </Reveal>

        <ol className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {process.map((step, i) => (
            <Reveal as="li" key={step.title} index={i} className="border-t border-line pt-6">
              <span className="numeral font-display text-[2.5rem] leading-none text-line-strong">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-5 font-display text-heading text-ink">{step.title}</h3>
              <p className="mt-3 text-[0.9375rem] leading-relaxed text-stone">{step.body}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* --- Materials ------------------------------------------------------ */}
      <section id="matieres" className="texture-grain scroll-mt-28 bg-ink text-paper">
        <div className="on-ink shell-gutter py-[clamp(4rem,10vw,8rem)]">
          <Reveal className="flex items-center gap-4">
            <h2 className="label-eyebrow text-brass-soft">{dict.craft.materialsTitle}</h2>
            <Reveal variant="rule" delay={140} as="span" className="block h-px w-14 bg-line-dark" />
          </Reveal>

          <Reveal delay={160}>
            <p className="prose-editorial mt-6 text-paper/60">{dict.craft.materialsBody}</p>
          </Reveal>

          <div className="mt-14 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:mt-20 lg:grid-cols-4">
            {materials.map((material, i) => (
              <Reveal key={material.id} index={i % 4} variant="mask">
                <div className="aspect-square overflow-hidden bg-graphite">
                  <Image
                    src={material.image}
                    alt={pick(material.name, locale)}
                    width={1200}
                    height={1200}
                    sizes="(min-width: 1024px) 22vw, (min-width: 640px) 30vw, 45vw"
                    className="size-full object-cover"
                  />
                </div>
                <h3 className="mt-4 font-display text-[1.35rem] text-paper">
                  {pick(material.name, locale)}
                </h3>
                <p className="mt-2 text-[0.875rem] leading-relaxed text-paper/50">
                  {pick(material.description, locale)}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* --- Guarantee + bespoke ------------------------------------------- */}
      <section
        id="retours"
        className="shell-gutter grid scroll-mt-28 gap-12 py-[clamp(4rem,10vw,8rem)] lg:grid-cols-2 lg:gap-20"
      >
        <Reveal id="entretien" className="scroll-mt-28">
          <h2 className="label-eyebrow text-brass">{dict.craft.guaranteeTitle}</h2>
          <p className="mt-6 max-w-[48ch] text-[1.0625rem] leading-[1.85] text-stone">
            {dict.craft.guaranteeBody}
          </p>
        </Reveal>

        <Reveal delay={140} id="livraison" className="scroll-mt-28">
          <h2 className="label-eyebrow text-brass">{dict.craft.bespokeTitle}</h2>
          <p className="mt-6 max-w-[48ch] text-[1.0625rem] leading-[1.85] text-stone">
            {dict.craft.bespokeBody}
          </p>
          <Button asChild className="mt-8">
            <Link href={`/${locale}/demande-devis`}>
              {dict.craft.bespokeCta}
              <ButtonArrow />
            </Link>
          </Button>
        </Reveal>
      </section>

      {/* --- Response-time promise ------------------------------------------ */}
      <section className="shell-gutter pb-[clamp(3rem,8vw,6rem)]">
        <Reveal className="flex flex-col gap-6 border border-line bg-canvas/50 p-8 sm:flex-row sm:items-center sm:justify-between lg:p-12">
          <div>
            <h2 className="label-eyebrow text-brass">{dict.contact.responseTitle}</h2>
            <p className="prose-editorial mt-4 max-w-[52ch]">{dict.contact.responseBody}</p>
          </div>
          <p className="label-eyebrow shrink-0 border border-ink px-6 py-4 text-ink">
            {dict.contact.responseBadge}
          </p>
        </Reveal>
      </section>

      {/* --- FAQ ------------------------------------------------------------ */}
      <section id="faq" className="shell-gutter scroll-mt-28 pb-[clamp(4rem,10vw,8rem)]">
        <Reveal className="flex items-center gap-4">
          <h2 className="label-eyebrow text-brass">{dict.faq.eyebrow}</h2>
          <Reveal variant="rule" delay={140} as="span" className="block h-px w-14 bg-line-strong" />
        </Reveal>

        <SplitHeadline
          as="h3"
          text={dict.faq.title}
          delay={120}
          step={48}
          className="font-display mb-12 mt-6 max-w-[20ch] text-title text-ink"
        />

        <FaqAccordion />
      </section>

      {/* --- Locations ------------------------------------------------------ */}
      <section id="contact" className="shell-gutter scroll-mt-28 pb-[clamp(5rem,12vw,10rem)]">
        <Reveal className="flex items-center gap-4">
          <h2 className="label-eyebrow text-brass">{dict.contact.eyebrow}</h2>
          <Reveal variant="rule" delay={140} as="span" className="block h-px w-14 bg-line-strong" />
        </Reveal>

        <SplitHeadline
          as="h3"
          text={dict.contact.title}
          delay={120}
          step={48}
          className="font-display mb-12 mt-6 text-title text-ink"
        />

        <Locations />
      </section>
    </>
  );
}
