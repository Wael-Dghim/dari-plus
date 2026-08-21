"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Locale, Localized } from "@/lib/types";
import type { Dictionary } from "@/i18n/dictionaries";
import { t as interpolate } from "@/i18n";

interface LocaleContextValue {
  locale: Locale;
  dir: "ltr" | "rtl";
  isRtl: boolean;
  dict: Dictionary;
  /** Reads a `Localized` field in the active locale. */
  L: (value: Localized | undefined) => string;
  /** Fills `{placeholder}` tokens in a dictionary string. */
  t: (template: string, vars?: Record<string, string | number>) => string;
  /** Prefixes a path with the active locale. */
  href: (path: string) => string;
  /** +1 in LTR, −1 in RTL — for animation offsets that must follow reading order. */
  flow: 1 | -1;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({
  locale,
  dict,
  children,
}: {
  locale: Locale;
  dict: Dictionary;
  children: ReactNode;
}) {
  const value = useMemo<LocaleContextValue>(() => {
    const isRtl = locale === "ar";
    return {
      locale,
      dir: isRtl ? "rtl" : "ltr",
      isRtl,
      dict,
      L: (v) => (v ? v[locale] || v.fr : ""),
      t: (template, vars) => interpolate(template, vars),
      href: (path) => `/${locale}${path === "/" ? "" : path.startsWith("/") ? path : `/${path}`}`,
      flow: isRtl ? -1 : 1,
    };
  }, [locale, dict]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used inside <LocaleProvider>");
  return ctx;
}
