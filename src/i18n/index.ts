import type { Locale, Localized } from "@/lib/types";
import { dictionaries, type Dictionary } from "./dictionaries";
import { DEFAULT_LOCALE, isLocale } from "./config";

export type { Dictionary };
export * from "./config";

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE];
}

/** Narrows an untrusted route param to a Locale. */
export function resolveLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

/** Reads a `Localized` field. Falls back to French when a translation is empty. */
export function pick(value: Localized | undefined, locale: Locale): string {
  if (!value) return "";
  return value[locale]?.trim() || value.fr;
}

/**
 * Fills `{placeholder}` tokens.
 *   t("{count} pièces", { count: 3 }) → "3 pièces"
 */
export function t(
  template: string,
  vars: Record<string, string | number> = {},
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in vars ? String(vars[key]) : match,
  );
}

/**
 * Plural selection for the two forms the copy actually needs.
 * French: 0 and 1 take the singular. Arabic's full six-form system is
 * overkill here — the AR strings are written so one form covers 2+.
 */
export function plural(
  count: number,
  singular: string,
  pluralForm: string,
  locale: Locale,
): string {
  const useSingular = locale === "fr" ? count <= 1 : count === 1;
  return t(useSingular ? singular : pluralForm, { count });
}
