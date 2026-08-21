"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { EASE, transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/locale-provider";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import type { HeaderCategory } from "@/components/layout/header";

/**
 * Mobile navigation.
 *
 * A full-height sheet rather than a shrunken desktop menu: large touch targets,
 * the category list laid out as an index, and the language switch and account
 * link given real prominence at the foot instead of hiding behind an icon.
 * Entries cascade in so the list assembles itself rather than appearing whole.
 */
export function MobileNav({
  open,
  onClose,
  categories,
  signedIn,
}: {
  open: boolean;
  onClose: () => void;
  categories: HeaderCategory[];
  signedIn: boolean;
}) {
  const { dict, L, href, isRtl } = useLocale();

  const primary = [
    { label: dict.nav.allProducts, to: href("/produits") },
    { label: dict.nav.bespoke, to: href("/demande-devis") },
    { label: dict.projects.eyebrow, to: href("/realisations") },
    { label: dict.nav.craft, to: href("/savoir-faire") },
  ];

  return (
    <Dialog.Root open={open} onOpenChange={(next) => (next ? null : onClose())}>
      <AnimatePresence>
        {open ? (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="fixed inset-0 z-90 bg-ink/30 lg:hidden"
              />
            </Dialog.Overlay>

            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.nav
                initial={{ x: isRtl ? "100%" : "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: isRtl ? "100%" : "-100%" }}
                transition={transitions.drawer}
                aria-label={dict.a11y.mainNav}
                className={cn(
                  "fixed inset-y-0 z-100 flex w-full max-w-[26rem] flex-col bg-paper lg:hidden",
                  isRtl ? "end-0" : "start-0",
                )}
              >
                <Dialog.Title className="sr-only">{dict.nav.menu}</Dialog.Title>

                <div className="flex items-center justify-between border-b border-line px-6 py-6">
                  <span className="font-display text-[1.6rem] leading-none tracking-[0.12em]">
                    DARI<span className="text-brass">+</span>
                  </span>
                  <Dialog.Close
                    aria-label={dict.nav.closeMenu}
                    className="-me-2 flex size-10 items-center justify-center text-stone"
                  >
                    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
                      <path d="M1 1L14 14M14 1L1 14" stroke="currentColor" strokeWidth="1.2" />
                    </svg>
                  </Dialog.Close>
                </div>

                <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-8">
                  <ul className="flex flex-col">
                    {primary.map((item, i) => (
                      <MobileItem key={item.to} index={i} onClose={onClose} to={item.to}>
                        <span className="font-display text-[2rem] leading-tight">
                          {item.label}
                        </span>
                      </MobileItem>
                    ))}
                  </ul>

                  <p className="label-eyebrow mt-12 mb-5 text-mist">
                    {dict.nav.collection}
                  </p>
                  <ul className="flex flex-col border-t border-line">
                    {categories.map((category, i) => (
                      <MobileItem
                        key={category.id}
                        index={primary.length + i}
                        onClose={onClose}
                        to={href(`/produits?categorie=${category.slug}`)}
                        compact
                      >
                        <span className="flex items-center justify-between gap-4 py-4">
                          <span className="text-[1.0625rem] text-ink">
                            {L(category.name)}
                          </span>
                          <span
                            aria-hidden="true"
                            className="text-mist rtl:-scale-x-100"
                          >
                            →
                          </span>
                        </span>
                      </MobileItem>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-between border-t border-line px-6 py-6">
                  <Link
                    href={href(signedIn ? "/compte" : "/compte/connexion")}
                    onClick={onClose}
                    className="label-eyebrow text-ink"
                  >
                    {dict.nav.account}
                  </Link>
                  <LanguageSwitcher />
                </div>
              </motion.nav>
            </Dialog.Content>
          </Dialog.Portal>
        ) : null}
      </AnimatePresence>
    </Dialog.Root>
  );
}

function MobileItem({
  index,
  to,
  onClose,
  compact,
  children,
}: {
  index: number;
  to: string;
  onClose: () => void;
  compact?: boolean;
  children: React.ReactNode;
}) {
  return (
    <motion.li
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, delay: 0.12 + index * 0.045, ease: EASE.outQuint }}
      className={compact ? "border-b border-line" : undefined}
    >
      <Link
        href={to}
        onClick={onClose}
        className={cn(
          "block transition-opacity duration-200 hover:opacity-60",
          compact ? "" : "py-2",
        )}
      >
        {children}
      </Link>
    </motion.li>
  );
}
