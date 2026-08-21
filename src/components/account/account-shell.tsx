"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import type { PublicCustomer } from "@/lib/types";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/locale-provider";
import { logoutAction } from "@/server/actions/auth";
import { Reveal } from "@/components/motion/reveal";
import { SplitHeadline } from "@/components/motion/split-headline";

/**
 * Account shell: greeting, tab rail, and the signed-in frame every account page
 * renders inside. The active tab is marked by a rule that slides between items
 * using a shared layout id, so the indicator travels rather than blinking.
 */
export function AccountShell({
  customer,
  children,
}: {
  customer: PublicCustomer;
  children: React.ReactNode;
}) {
  const { dict, t, href } = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const tabs = [
    { label: dict.account.profile, to: href("/compte") },
    { label: dict.account.orders, to: href("/compte/commandes") },
    { label: dict.account.addresses, to: href("/compte/adresses") },
  ];

  const isActive = (to: string) =>
    to.endsWith("/compte") ? pathname === to : pathname.startsWith(to);

  const signOut = async () => {
    await logoutAction();
    router.push(href("/"));
    router.refresh();
  };

  return (
    <div className="shell-gutter pt-32 pb-[clamp(5rem,12vw,10rem)] lg:pt-44">
      <header className="mb-12 lg:mb-16">
        <Reveal className="flex items-center gap-4">
          <span className="label-eyebrow text-brass">{dict.account.title}</span>
          <Reveal variant="rule" delay={140} as="span" className="block h-px w-14 bg-line-strong" />
        </Reveal>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
          <SplitHeadline
            as="h1"
            text={t(dict.account.greeting, { name: customer.firstName })}
            delay={100}
            step={60}
            className="font-display text-display text-ink"
          />
          <button
            type="button"
            onClick={signOut}
            className="label-eyebrow text-stone transition-colors hover:text-ink"
          >
            {dict.account.logout}
          </button>
        </div>
      </header>

      <nav className="mb-12 border-b border-line lg:mb-16" aria-label={dict.account.title}>
        <ul className="flex flex-wrap gap-8">
          {tabs.map((tab) => {
            const active = isActive(tab.to);
            return (
              <li key={tab.to} className="relative">
                <Link
                  href={tab.to}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "label-eyebrow block py-4 transition-colors duration-200",
                    active ? "text-ink" : "text-mist hover:text-stone",
                  )}
                >
                  {tab.label}
                </Link>
                {active ? (
                  <motion.span
                    layoutId="account-tab"
                    transition={{ duration: 0.42, ease: EASE.outQuint }}
                    className="absolute inset-x-0 -bottom-px h-px bg-ink"
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
      </nav>

      {children}
    </div>
  );
}
