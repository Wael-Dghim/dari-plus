import type { Metadata } from "next";
import Link from "next/link";
import { formatDate } from "@/lib/format";
import { getDictionary, ogLocale, resolveLocale } from "@/i18n";
import { Reveal } from "@/components/motion/reveal";
import { SplitHeadline } from "@/components/motion/split-headline";
import { Button, ButtonArrow } from "@/components/ui/button";

/** Last substantive revision of this policy. */
const UPDATED_AT = "2025-06-01T00:00:00.000Z";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);

  return {
    title: dict.meta.privacyTitle,
    description: dict.meta.privacyDescription,
    alternates: {
      canonical: `/${locale}/confidentialite`,
      languages: {
        "fr-TN": "/fr/confidentialite",
        "ar-TN": "/ar/confidentialite",
      },
    },
    openGraph: {
      type: "article",
      title: dict.meta.privacyTitle,
      description: dict.meta.privacyDescription,
      locale: ogLocale(locale),
    },
  };
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);

  const sections = [
    { id: "donnees", title: dict.privacy.s1Title, body: dict.privacy.s1Body },
    { id: "usage", title: dict.privacy.s2Title, body: dict.privacy.s2Body },
    { id: "conservation", title: dict.privacy.s3Title, body: dict.privacy.s3Body },
    { id: "partage", title: dict.privacy.s4Title, body: dict.privacy.s4Body },
    { id: "cookies", title: dict.privacy.s5Title, body: dict.privacy.s5Body },
    { id: "droits", title: dict.privacy.s6Title, body: dict.privacy.s6Body },
    { id: "contact", title: dict.privacy.s7Title, body: dict.privacy.s7Body },
  ];

  return (
    <div className="shell-gutter pt-32 pb-[clamp(5rem,12vw,10rem)] lg:pt-44">
      <header className="mb-14 lg:mb-20">
        <Reveal className="flex items-center gap-4">
          <span className="label-eyebrow text-brass">{dict.privacy.eyebrow}</span>
          <Reveal variant="rule" delay={140} as="span" className="block h-px w-14 bg-line-strong" />
        </Reveal>

        <SplitHeadline
          as="h1"
          text={dict.privacy.title}
          delay={100}
          step={54}
          className="font-display mt-6 max-w-[20ch] text-display text-ink"
        />

        <Reveal delay={220}>
          <p className="prose-editorial mt-6">{dict.privacy.intro}</p>
        </Reveal>

        <Reveal delay={280}>
          <p className="numeral label-meta mt-8 text-mist">
            {dict.privacy.updated} — {formatDate(UPDATED_AT, locale)}
          </p>
        </Reveal>
      </header>

      <div className="grid gap-14 lg:grid-cols-[16rem_1fr] lg:gap-20">
        {/* --- Index -------------------------------------------------------- */}
        <nav aria-label={dict.privacy.eyebrow} className="lg:sticky lg:top-32 lg:self-start">
          <ol className="flex flex-col gap-3 border-t border-line pt-6">
            {sections.map((section, i) => (
              <Reveal as="li" key={section.id} index={i}>
                <a
                  href={`#${section.id}`}
                  className="group/toc flex items-baseline gap-3 text-[0.875rem] text-stone transition-colors hover:text-ink"
                >
                  <span className="numeral text-[0.75rem] text-mist">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {section.title}
                </a>
              </Reveal>
            ))}
          </ol>
        </nav>

        {/* --- Body --------------------------------------------------------- */}
        <div className="max-w-[62ch]">
          {sections.map((section, i) => (
            <Reveal
              as="section"
              key={section.id}
              id={section.id}
              index={i}
              className="scroll-mt-28 border-b border-line pb-10 pt-10 first:pt-0"
            >
              <h2 className="font-display text-heading text-ink">{section.title}</h2>
              <p className="mt-4 text-[1rem] leading-[1.85] text-stone">{section.body}</p>
            </Reveal>
          ))}

          <Reveal delay={200} className="mt-12 flex flex-wrap items-center gap-4">
            <Button asChild variant="outline">
              <Link href={`/${locale}`}>
                {dict.common.backHome}
                <ButtonArrow />
              </Link>
            </Button>
            <Button asChild variant="link" size="inline">
              <Link href={`/${locale}/savoir-faire#contact`}>{dict.footer.contact}</Link>
            </Button>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
