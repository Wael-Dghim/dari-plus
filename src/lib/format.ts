import type { Locale } from "@/lib/types";

/**
 * Money formatting.
 *
 * Amounts are integers in millimes (1 TND = 1000 millimes) everywhere in the
 * system. The dinar's minor unit is a thousandth, so a price is rendered with
 * three decimals only when it actually has a fractional part — catalogue prices
 * are whole dinars and read as "480 TND".
 *
 * Digits stay Latin in both locales: Tunisia uses Western Arabic numerals, and
 * prices are wrapped in `.numeral` (LTR-isolated) so they survive RTL context.
 */

const CURRENCY: Record<Locale, string> = { fr: "TND", ar: "د.ت" };

/** Thin non-breaking space — keeps "3 400" and "480 TND" from wrapping. */
const NNBSP = " ";
const NBSP = " ";

function groupThousands(value: string): string {
  return value.replace(/\B(?=(\d{3})+(?!\d))/g, NNBSP);
}

/** `480000` → `"480 TND"` · `480500` → `"480,500 TND"` */
export function formatPrice(millimes: number, locale: Locale = "fr"): string {
  const amount = formatAmount(millimes, locale);
  return locale === "ar"
    ? `${amount}${NBSP}${CURRENCY.ar}`
    : `${amount}${NBSP}${CURRENCY.fr}`;
}

/** The number alone, no currency — for inputs and totals tables. */
export function formatAmount(millimes: number, locale: Locale = "fr"): string {
  const negative = millimes < 0;
  const abs = Math.abs(Math.round(millimes));
  const whole = Math.floor(abs / 1000);
  const frac = abs % 1000;
  const decimalSeparator = locale === "ar" ? "," : ",";

  let out = groupThousands(String(whole));
  if (frac !== 0) {
    out += decimalSeparator + String(frac).padStart(3, "0").replace(/0+$/, "");
  }
  return negative ? `−${out}` : out;
}

/** "À partir de 480 TND" / "ابتداءً من 480 د.ت" */
export function formatFromPrice(millimes: number, locale: Locale): string {
  const price = formatPrice(millimes, locale);
  return locale === "ar" ? `ابتداءً من ${price}` : `À partir de ${price}`;
}

/** Parses a user-typed dinar amount into millimes. */
export function parseAmountToMillimes(input: string): number | null {
  const normalised = input.replace(/[\s  ]/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,3})?$/.test(normalised)) return null;
  return Math.round(Number.parseFloat(normalised) * 1000);
}

/* ==========================================================================
   Dates
   ========================================================================== */

const DATE_LOCALE: Record<Locale, string> = { fr: "fr-FR", ar: "ar-TN" };

export function formatDate(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(DATE_LOCALE[locale], {
    day: "numeric",
    month: "long",
    year: "numeric",
    // Arabic-Tunisian conventionally uses Latin digits.
    numberingSystem: "latn",
  }).format(date);
}

export function formatDateTime(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(DATE_LOCALE[locale], {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    numberingSystem: "latn",
  }).format(date);
}

/* ==========================================================================
   References
   ========================================================================== */

const REF_ALPHABET = "ACDEFGHJKLMNPQRTUVWXY3456789"; // no ambiguous glyphs

function randomRef(length: number): string {
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += REF_ALPHABET[Math.floor(Math.random() * REF_ALPHABET.length)];
  }
  return out;
}

/** `DP-2025-K4T9XA` — quoted to customers, so it must be readable aloud. */
export function generateOrderReference(): string {
  return `DP-${new Date().getFullYear()}-${randomRef(6)}`;
}

/** `DV-2025-P7M2QE` — devis (quote request). */
export function generateQuoteReference(): string {
  return `DV-${new Date().getFullYear()}-${randomRef(6)}`;
}
