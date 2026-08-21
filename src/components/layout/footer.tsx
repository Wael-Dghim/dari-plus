"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Localized } from "@/lib/types";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/locale-provider";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Reveal } from "@/components/motion/reveal";

/**
 * Footer.
 *
 * Set on ink, with the wordmark scaled up as a closing gesture — the page ends
 * on the brand rather than trailing off into small print.
 */
export function Footer({
  categories,
}: {
  categories: { id: string; slug: string; name: Localized }[];
}) {
  const { dict, L, href } = useLocale();

  const columns = [
    {
      title: dict.footer.shop,
      links: [
        { label: dict.nav.allProducts, to: href("/produits") },
        ...categories.slice(0, 5).map((c) => ({
          label: L(c.name),
          to: href(`/produits?categorie=${c.slug}`),
        })),
      ],
    },
    {
      title: dict.footer.about,
      links: [
        { label: dict.footer.craft, to: href("/savoir-faire") },
        { label: dict.projects.eyebrow, to: href("/realisations") },
        { label: dict.footer.bespoke, to: href("/demande-devis") },
        { label: dict.nav.account, to: href("/compte") },
      ],
    },
    {
      title: dict.footer.help,
      links: [
        { label: dict.faq.eyebrow, to: href("/savoir-faire#faq") },
        { label: dict.footer.delivery, to: href("/savoir-faire#livraison") },
        { label: dict.footer.care, to: href("/savoir-faire#entretien") },
        { label: dict.footer.returns, to: href("/savoir-faire#retours") },
        { label: dict.footer.contact, to: href("/savoir-faire#contact") },
      ],
    },
  ];

  return (
    <footer className="texture-grain relative mt-auto bg-ink text-paper">
      <div className="on-ink shell-gutter pt-24 pb-10 lg:pt-32">
        {/* --- Newsletter ------------------------------------------------ */}
        <Reveal className="grid gap-10 border-b border-line-dark pb-16 lg:grid-cols-[1fr_1fr] lg:gap-20 lg:pb-20">
          <div>
            <h2 className="font-display text-[clamp(1.75rem,3vw,2.75rem)] leading-tight">
              {dict.footer.newsletterTitle}
            </h2>
            <p className="prose-editorial mt-4 text-mist">{dict.footer.newsletterBody}</p>
          </div>
          <NewsletterForm />
        </Reveal>

        {/* --- Link columns ---------------------------------------------- */}
        <div className="grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-4 lg:py-20">
          {columns.map((column, index) => (
            <Reveal key={column.title} index={index}>
              <h3 className="label-eyebrow text-brass-soft">{column.title}</h3>
              <ul className="mt-6 flex flex-col gap-3.5">
                {column.links.map((link) => (
                  <li key={link.to + link.label}>
                    <Link
                      href={link.to}
                      className={cn(
                        "group/link relative inline-block text-[0.9375rem] text-paper/75",
                        "transition-colors duration-200 hover:text-paper",
                      )}
                    >
                      {link.label}
                      <span className="absolute inset-x-0 -bottom-0.5 h-px origin-right scale-x-0 bg-current transition-transform duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/link:origin-left group-hover/link:scale-x-100 rtl:origin-left rtl:group-hover/link:origin-right" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}

          <Reveal index={3}>
            <h3 className="label-eyebrow text-brass-soft">{dict.footer.contact}</h3>
            <address className="mt-6 flex flex-col gap-3.5 text-[0.9375rem] not-italic text-paper/75">
              <span>{dict.footer.address}</span>
              <span>{dict.footer.atelier}</span>
              <a
                href="mailto:atelier@dariplus.tn"
                className="numeral transition-colors hover:text-paper"
              >
                atelier@dariplus.tn
              </a>
              <a href="tel:+21671000000" className="numeral transition-colors hover:text-paper">
                +216 71 000 000
              </a>
            </address>
          </Reveal>
        </div>

        {/* --- Oversized wordmark ---------------------------------------- */}
        <Reveal variant="mask" className="border-t border-line-dark pt-10">
          <p
            aria-hidden="true"
            className="font-display leading-[0.8] tracking-[0.02em] text-paper/10 text-[clamp(4rem,17vw,15rem)]"
          >
            DARI<span className="text-brass/30">+</span>
          </p>
        </Reveal>

        {/* --- Legal ------------------------------------------------------ */}
        <div className="mt-10 flex flex-col gap-6 border-t border-line-dark pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[0.75rem] text-mist">
            © <span className="numeral">{new Date().getFullYear()}</span>{" "}
            {dict.brand.name} — {dict.footer.rights}
          </p>
          <div className="flex items-center gap-7">
            <Link
              href={href("/confidentialite")}
              className="text-[0.75rem] text-mist transition-colors hover:text-paper"
            >
              {dict.footer.privacy}
            </Link>
            <Link
              href={href("/savoir-faire#contact")}
              className="text-[0.75rem] text-mist transition-colors hover:text-paper"
            >
              {dict.footer.contact}
            </Link>
            <LanguageSwitcher />
          </div>
        </div>
      </div>
    </footer>
  );
}

/**
 * Newsletter sign-up.
 *
 * Local-only: it acknowledges the address and stops there. Wiring a real list
 * is a deliberate follow-up rather than a fake success message — see the note
 * in README under "Not wired up".
 */
function NewsletterForm() {
  const { dict } = useLocale();
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!email.includes("@")) return;
    setDone(true);
  };

  return (
    <div className="lg:pt-3">
      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.p
            key="done"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE.outQuint }}
            className="text-[0.9375rem] text-brass-soft"
            role="status"
          >
            {dict.footer.newsletterDone}
          </motion.p>
        ) : (
          <motion.form
            key="form"
            onSubmit={submit}
            initial={false}
            exit={{ opacity: 0 }}
            className="flex items-end gap-4"
          >
            <div className="flex-1">
              <label htmlFor="newsletter-email" className="sr-only">
                {dict.footer.newsletterPlaceholder}
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={dict.footer.newsletterPlaceholder}
                className={cn(
                  "w-full border-0 border-b border-line-dark bg-transparent pb-3",
                  "text-[1rem] text-paper placeholder:text-mist/70",
                  "transition-colors duration-200 focus:border-brass-soft focus:outline-none",
                )}
              />
            </div>
            <button
              type="submit"
              className={cn(
                "group/sub label-eyebrow shrink-0 border-b border-brass-soft pb-3 text-brass-soft",
                "transition-colors duration-200 hover:text-paper",
              )}
            >
              {dict.footer.newsletterCta}
              <span className="ms-2 inline-block transition-transform duration-300 group-hover/sub:translate-x-1 rtl:group-hover/sub:-translate-x-1">
                <span className="inline-block rtl:-scale-x-100">→</span>
              </span>
            </button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
