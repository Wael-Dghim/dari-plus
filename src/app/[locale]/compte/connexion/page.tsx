import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getDictionary, resolveLocale } from "@/i18n";
import { getCurrentCustomer } from "@/server/auth/session";
import { LoginForm } from "@/components/account/auth-forms";
import { Reveal } from "@/components/motion/reveal";
import { SplitHeadline } from "@/components/motion/split-headline";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);

  return {
    title: `${dict.account.loginTitle} — DARI+`,
    description: dict.account.loginBody,
    robots: { index: false, follow: true },
    alternates: { canonical: `/${locale}/compte/connexion` },
  };
}

export default async function LoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);

  if (await getCurrentCustomer()) redirect(`/${locale}/compte`);

  return (
    <div className="shell-gutter pt-32 pb-[clamp(5rem,12vw,10rem)] lg:pt-44">
      <header className="mb-12">
        <Reveal className="flex items-center gap-4">
          <span className="label-eyebrow text-brass">{dict.account.title}</span>
          <Reveal variant="rule" delay={140} as="span" className="block h-px w-14 bg-line-strong" />
        </Reveal>
        <SplitHeadline
          as="h1"
          text={dict.account.loginTitle}
          delay={100}
          step={60}
          className="font-display mt-6 text-display text-ink"
        />
        <Reveal delay={220}>
          <p className="prose-editorial mt-4">{dict.account.loginBody}</p>
        </Reveal>
      </header>

      <Reveal delay={300}>
        <LoginForm />
      </Reveal>
    </div>
  );
}
