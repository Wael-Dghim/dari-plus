"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Category, Localized } from "@/lib/types";
import { EASE, transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useCart } from "@/components/providers/cart-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { MobileNav } from "@/components/layout/mobile-nav";

export interface HeaderCategory {
  id: string;
  slug: string;
  name: Localized;
  tagline: Localized;
  group: Category["group"];
  image: string;
}

/**
 * Site header.
 *
 * Two states. Over a hero it is transparent with inverted type, floating on the
 * image. Once scrolled it becomes a solid bar with a hairline and a blur — the
 * transition is on background and colour only, so it never reflows the page.
 */
export function Header({
  categories,
  signedIn = false,
}: {
  categories: HeaderCategory[];
  signedIn?: boolean;
}) {
  const { dict, L, href, locale } = useLocale();
  const { cart, openCart, pulse } = useCart();
  const pathname = usePathname();

  const [scrolled, setScrolled] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* --- Scroll state ------------------------------------------------------ */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* --- Close menus on navigation ----------------------------------------- */
  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [pathname]);

  /* --- Hover intent: a short delay stops the panel flickering shut when the
         pointer crosses the gap between trigger and panel. ------------------ */
  const scheduleClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpenMenu(null), 140);
  };
  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  };

  useEffect(() => () => cancelClose(), []);

  // The header floats over the hero on the homepage only; every other route
  // opens beneath a solid bar. Derived from the path rather than passed down,
  // so the shared layout doesn't need to know which page it is rendering.
  const overlay = pathname === `/${locale}` || pathname === `/${locale}/`;
  const dark = overlay && !scrolled && !openMenu;
  const mobilier = categories.filter((c) => c.group === "mobilier");
  const decoration = categories.filter((c) => c.group === "decoration");

  const groups: { key: string; label: string; items: HeaderCategory[] }[] = [
    { key: "mobilier", label: dict.nav.mobilier, items: mobilier },
    { key: "decoration", label: dict.nav.decoration, items: decoration },
  ];

  return (
    <>
      <a
        href="#main"
        className={cn(
          "sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-200",
          "focus:bg-ink focus:px-5 focus:py-3 focus:text-paper label-meta",
        )}
      >
        {dict.nav.skipToContent}
      </a>

      <header
        onMouseLeave={scheduleClose}
        className={cn(
          "fixed inset-x-0 top-0 z-80",
          "transition-[background-color,border-color,color,backdrop-filter] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
          dark
            ? "on-ink border-b border-transparent bg-transparent text-paper"
            : "border-b border-line bg-paper/85 text-ink backdrop-blur-xl",
        )}
      >
        <div
          className={cn(
            "shell-gutter flex items-center justify-between gap-8",
            "transition-[height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
            scrolled ? "h-16 lg:h-[4.5rem]" : "h-20 lg:h-24",
          )}
        >
          {/* --- Wordmark ---------------------------------------------- */}
          <Link
            href={href("/")}
            className="group/logo -m-2 flex items-baseline gap-2 p-2"
            aria-label={dict.brand.name}
          >
            <span className="font-display text-[1.75rem] leading-none tracking-[0.12em]">
              DARI
            </span>
            <span
              className={cn(
                "inline-block font-display text-[1.35rem] leading-none text-brass",
                "transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                "group-hover/logo:rotate-90",
              )}
            >
              +
            </span>
          </Link>

          {/* --- Primary nav -------------------------------------------- */}
          <nav
            aria-label={dict.a11y.mainNav}
            className="hidden items-center gap-9 lg:flex"
          >
            <NavLink href={href("/produits")} active={pathname.endsWith("/produits")}>
              {dict.nav.collection}
            </NavLink>

            {groups.map((group) =>
              group.items.length ? (
                <div
                  key={group.key}
                  onMouseEnter={() => {
                    cancelClose();
                    setOpenMenu(group.key);
                  }}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenMenu((current) => (current === group.key ? null : group.key))
                    }
                    aria-expanded={openMenu === group.key}
                    className={cn(
                      "label-eyebrow group/nav relative py-2 transition-opacity duration-200",
                      openMenu === group.key ? "opacity-100" : "opacity-70 hover:opacity-100",
                    )}
                  >
                    {group.label}
                    <span
                      className={cn(
                        "absolute inset-x-0 -bottom-0.5 h-px origin-left bg-current rtl:origin-right",
                        "transition-transform duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                        openMenu === group.key ? "scale-x-100" : "scale-x-0",
                      )}
                    />
                  </button>
                </div>
              ) : null,
            )}

            <NavLink
              href={href("/demande-devis")}
              active={pathname.includes("/demande-devis")}
            >
              {dict.nav.bespoke}
            </NavLink>
            <NavLink
              href={href("/realisations")}
              active={pathname.includes("/realisations")}
            >
              {dict.projects.eyebrow}
            </NavLink>
            <NavLink
              href={href("/savoir-faire")}
              active={pathname.includes("/savoir-faire")}
            >
              {dict.nav.craft}
            </NavLink>
          </nav>

          {/* --- Utilities ---------------------------------------------- */}
          <div className="flex items-center gap-5 lg:gap-7">
            <LanguageSwitcher className="hidden sm:flex" />

            <Link
              href={href(signedIn ? "/compte" : "/compte/connexion")}
              className="label-eyebrow hidden opacity-70 transition-opacity duration-200 hover:opacity-100 sm:block"
            >
              {dict.nav.account}
            </Link>

            <CartButton count={cart.totals.itemCount} pulse={pulse} onClick={openCart} />

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={dict.nav.openMenu}
              className="-me-2 flex size-10 items-center justify-center lg:hidden"
            >
              <span className="flex w-5 flex-col gap-[5px]">
                <span className="h-px w-full bg-current" />
                <span className="h-px w-full bg-current" />
              </span>
            </button>
          </div>
        </div>

        {/* --- Category panel ------------------------------------------- */}
        <AnimatePresence>
          {openMenu ? (
            <motion.div
              key={openMenu}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.34, ease: EASE.outQuint }}
              onMouseEnter={cancelClose}
              className="absolute inset-x-0 top-full hidden border-b border-line bg-paper lg:block"
            >
              <div className="shell-gutter grid grid-cols-4 gap-x-10 gap-y-8 py-12">
                {(openMenu === "mobilier" ? mobilier : decoration).map((category, i) => (
                  <motion.div
                    key={category.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.42, delay: 0.04 + i * 0.05, ease: EASE.outQuint }}
                  >
                    <Link href={href(`/produits?categorie=${category.slug}`)} className="group/cat block">
                      <div className="relative aspect-4/3 overflow-hidden bg-canvas">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={category.image}
                          alt=""
                          loading="lazy"
                          className="size-full object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/cat:scale-[1.06]"
                        />
                      </div>
                      <p className="mt-4 font-display text-2xl text-ink">{L(category.name)}</p>
                      <p className="mt-1 text-[0.8125rem] leading-snug text-stone">
                        {L(category.tagline)}
                      </p>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      <MobileNav
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        categories={categories}
        signedIn={signedIn}
      />
    </>
  );
}

/* ==========================================================================
   Pieces
   ========================================================================== */

function NavLink({
  href: to,
  active,
  children,
}: {
  href: string;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={to}
      className={cn(
        "label-eyebrow group/nav relative py-2 transition-opacity duration-200",
        active ? "opacity-100" : "opacity-70 hover:opacity-100",
      )}
    >
      {children}
      <span
        className={cn(
          "absolute inset-x-0 -bottom-0.5 h-px origin-left bg-current rtl:origin-right",
          "transition-transform duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
          active ? "scale-x-100" : "scale-x-0 group-hover/nav:scale-x-100",
        )}
      />
    </Link>
  );
}

/**
 * Cart button. The count badge swaps with a vertical slide, and the whole mark
 * gives a single restrained pulse when something is added — enough to confirm
 * the action landed, not enough to demand attention.
 */
function CartButton({
  count,
  pulse,
  onClick,
}: {
  count: number;
  pulse: number;
  onClick: () => void;
}) {
  const { dict, t } = useLocale();

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t(dict.a11y.cartCount, { count })}
      className="group/cart relative -m-2 flex items-center gap-2.5 p-2"
    >
      <motion.span
        key={pulse}
        initial={pulse > 0 ? { scale: 1 } : false}
        animate={pulse > 0 ? { scale: [1, 1.18, 1] } : {}}
        transition={{ duration: 0.5, ease: EASE.outQuint, times: [0, 0.35, 1] }}
        className="inline-block"
      >
        <svg width="19" height="19" viewBox="0 0 19 19" fill="none" aria-hidden="true">
          <path
            d="M2.5 5.5h14l-1.4 11.2a1 1 0 0 1-1 .8H4.9a1 1 0 0 1-1-.8Z"
            stroke="currentColor"
            strokeWidth="1.1"
          />
          <path
            d="M6.6 5.5V4a2.9 2.9 0 0 1 5.8 0v1.5"
            stroke="currentColor"
            strokeWidth="1.1"
          />
        </svg>
      </motion.span>

      <span className="relative hidden h-4 w-5 overflow-hidden sm:block">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={count}
            initial={{ y: "100%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            exit={{ y: "-100%", opacity: 0 }}
            transition={transitions.fast}
            className="numeral absolute inset-0 text-[0.8125rem] leading-4"
          >
            {count}
          </motion.span>
        </AnimatePresence>
      </span>

      {/* Mobile: a dot rather than a number, to keep the bar uncluttered. */}
      <AnimatePresence>
        {count > 0 ? (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            transition={transitions.fast}
            className="absolute end-1 top-1 size-1.5 rounded-full bg-brass sm:hidden"
          />
        ) : null}
      </AnimatePresence>
    </button>
  );
}
