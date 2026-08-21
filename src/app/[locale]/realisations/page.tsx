import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getDictionary, ogLocale, resolveLocale } from "@/i18n";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/motion/reveal";
import { SplitHeadline } from "@/components/motion/split-headline";
import { Parallax } from "@/components/motion/parallax";
import { Button, ButtonArrow } from "@/components/ui/button";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);

  return {
    title: dict.meta.projectsTitle,
    description: dict.meta.projectsDescription,
    alternates: {
      canonical: `/${locale}/realisations`,
      languages: {
        "fr-TN": "/fr/realisations",
        "ar-TN": "/ar/realisations",
      },
    },
    openGraph: {
      type: "article",
      title: dict.meta.projectsTitle,
      description: dict.meta.projectsDescription,
      locale: ogLocale(locale),
    },
  };
}

export default async function ProjectsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);

  /**
   * Case studies.
   *
   * Structured as brief → response → outcome, with the real constraints named:
   * a wall that isn't square, salt air, a staircase too narrow for a finished
   * piece. That is what a prospective client is actually assessing — whether we
   * have met a problem like theirs — and it does more selling than an adjective.
   */
  const projects = [
    {
      title: dict.projects.p1Title,
      client: dict.projects.p1Client,
      brief: dict.projects.p1Brief,
      solution: dict.projects.p1Solution,
      outcome: dict.projects.p1Outcome,
      duration: dict.projects.p1Duration,
      pieces: dict.projects.p1Pieces,
      material: dict.projects.p1Material,
      image: "/images/editorial/collection-rangements.svg",
      detail: "/images/materials/chene.svg",
    },
    {
      title: dict.projects.p2Title,
      client: dict.projects.p2Client,
      brief: dict.projects.p2Brief,
      solution: dict.projects.p2Solution,
      outcome: dict.projects.p2Outcome,
      duration: dict.projects.p2Duration,
      pieces: dict.projects.p2Pieces,
      material: dict.projects.p2Material,
      image: "/images/editorial/collection-tables.svg",
      detail: "/images/materials/travertin.svg",
    },
    {
      title: dict.projects.p3Title,
      client: dict.projects.p3Client,
      brief: dict.projects.p3Brief,
      solution: dict.projects.p3Solution,
      outcome: dict.projects.p3Outcome,
      duration: dict.projects.p3Duration,
      pieces: dict.projects.p3Pieces,
      material: dict.projects.p3Material,
      image: "/images/editorial/bespoke.svg",
      detail: "/images/materials/noyer.svg",
    },
  ];

  return (
    <>
      <header className="shell-gutter pt-32 lg:pt-44">
        <Reveal className="flex items-center gap-4">
          <span className="label-eyebrow text-brass">{dict.projects.eyebrow}</span>
          <Reveal variant="rule" delay={140} as="span" className="block h-px w-14 bg-line-strong" />
        </Reveal>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:gap-20">
          <SplitHeadline
            as="h1"
            text={dict.projects.title}
            delay={100}
            step={54}
            className="font-display text-display text-ink"
          />
          <Reveal delay={220}>
            <p className="prose-editorial">{dict.projects.intro}</p>
          </Reveal>
        </div>
      </header>

      <div className="mt-16 flex flex-col lg:mt-24">
        {projects.map((project, index) => (
          <article
            key={project.title}
            className={cn(index % 2 === 1 && "texture-grain bg-canvas")}
          >
            <div className="shell-gutter py-[clamp(3.5rem,8vw,6rem)]">
              <div className="grid gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-20">
                {/* --- Imagery ------------------------------------------- */}
                <div className={cn("relative", index % 2 === 1 && "lg:order-2")}>
                  <Reveal variant="mask">
                    <Parallax amount={0.05} className="aspect-4/3 w-full bg-paper">
                      <Image
                        src={project.image}
                        alt={project.title}
                        width={2400}
                        height={1350}
                        sizes="(min-width: 1024px) 50vw, 100vw"
                        className="size-full object-cover"
                      />
                    </Parallax>
                  </Reveal>

                  <Reveal
                    variant="mask"
                    delay={200}
                    className={cn(
                      "absolute -bottom-8 w-[38%] max-w-[13rem]",
                      index % 2 === 1 ? "ltr:-end-5 rtl:-start-5" : "ltr:-start-5 rtl:-end-5",
                    )}
                  >
                    <div className="aspect-square bg-canvas shadow-[0_20px_50px_rgba(22,19,15,0.14)]">
                      <Image
                        src={project.detail}
                        alt={project.material}
                        width={1200}
                        height={1200}
                        sizes="(min-width: 1024px) 18vw, 38vw"
                        className="size-full object-cover"
                      />
                    </div>
                  </Reveal>
                </div>

                {/* --- Narrative ----------------------------------------- */}
                <div className={cn("pt-10 lg:pt-4", index % 2 === 1 && "lg:order-1")}>
                  <Reveal className="flex items-baseline gap-5">
                    <span className="numeral font-display text-[2.5rem] leading-none text-line-strong">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="label-eyebrow text-brass">{project.client}</span>
                  </Reveal>

                  <Reveal delay={100}>
                    <h2 className="font-display mt-5 max-w-[20ch] text-title text-ink">
                      {project.title}
                    </h2>
                  </Reveal>

                  <dl className="mt-9 flex flex-col gap-7">
                    {[
                      { label: dict.projects.brief, value: project.brief },
                      { label: dict.projects.solution, value: project.solution },
                      { label: dict.projects.outcome, value: project.outcome },
                    ].map((row, i) => (
                      <Reveal key={row.label} index={i} delay={180 + i * 80}>
                        <dt className="label-meta text-mist">{row.label}</dt>
                        <dd className="mt-2 max-w-[52ch] text-[1rem] leading-[1.8] text-stone">
                          {row.value}
                        </dd>
                      </Reveal>
                    ))}
                  </dl>

                  <Reveal delay={420}>
                    <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-line pt-6">
                      {[
                        { label: dict.projects.duration, value: project.duration },
                        { label: dict.projects.pieces, value: project.pieces },
                        { label: dict.projects.material, value: project.material },
                      ].map((spec) => (
                        <div key={spec.label}>
                          <dt className="label-meta text-mist">{spec.label}</dt>
                          <dd className="numeral mt-2 text-[0.9375rem] text-ink">
                            {spec.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </Reveal>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* --- CTA ------------------------------------------------------------ */}
      <section className="texture-grain bg-ink text-paper">
        <div className="on-ink shell-gutter grid gap-8 py-[clamp(4rem,9vw,7rem)] lg:grid-cols-[1.3fr_1fr] lg:items-end lg:gap-20">
          <SplitHeadline
            as="h2"
            text={dict.home.bespokeTitle}
            delay={100}
            step={48}
            className="font-display max-w-[16ch] text-title text-paper"
          />
          <Reveal delay={200} className="flex flex-col gap-6">
            <p className="prose-editorial text-paper/60">{dict.home.bespokeBody}</p>
            <Button asChild variant="inverse" className="self-start">
              <Link href={`/${locale}/demande-devis`}>
                {dict.projects.cta}
                <ButtonArrow />
              </Link>
            </Button>
          </Reveal>
        </div>
      </section>
    </>
  );
}
