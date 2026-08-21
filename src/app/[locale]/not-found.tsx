import { headers } from "next/headers";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";
import { NotFoundArt } from "@/components/errors/not-found-art";

/**
 * Locale-scoped 404. Rendered inside the locale layout, so the header, footer
 * and cart are all present — a missing page should still be somewhere you can
 * navigate out of, not a dead end.
 *
 * Not-found boundaries receive no route params, so the language comes from the
 * same `x-dari-locale` request header the middleware sets for the root layout.
 * That keeps an Arabic 404 in Arabic rather than falling back to French.
 */
export default async function LocaleNotFound() {
  const header = (await headers()).get("x-dari-locale");
  const locale = isLocale(header) ? header : DEFAULT_LOCALE;

  return <NotFoundArt locale={locale} />;
}
