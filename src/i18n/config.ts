import type { Locale } from "@/lib/types";

export const LOCALES = ["fr", "ar"] as const;
export const DEFAULT_LOCALE: Locale = "fr";
export const LOCALE_COOKIE = "dari_locale";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function dirOf(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

/** `<html lang>` value. */
export function htmlLang(locale: Locale): string {
  return locale === "ar" ? "ar-TN" : "fr-TN";
}

/** Open Graph locale identifier. */
export function ogLocale(locale: Locale): string {
  return locale === "ar" ? "ar_TN" : "fr_TN";
}

/**
 * Route paths are French in both locales (`/ar/produits`, not `/ar/montajat`).
 * Keeping one canonical set of slugs means a link can be swapped between
 * languages by exchanging the prefix alone — no route table lookup, and shared
 * URLs survive a language change.
 */
export function localePath(locale: Locale, path: string): string {
  const clean = path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
  return `/${locale}${clean}`;
}

/** Swaps the locale segment of a pathname, preserving the rest. */
export function switchLocalePath(pathname: string, next: Locale): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length && isLocale(segments[0])) {
    segments[0] = next;
    return `/${segments.join("/")}`;
  }
  return `/${next}${pathname === "/" ? "" : pathname}`;
}

/** The opposite locale — the switcher only ever has two states. */
export function otherLocale(locale: Locale): Locale {
  return locale === "fr" ? "ar" : "fr";
}
