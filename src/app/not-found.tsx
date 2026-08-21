import { headers } from "next/headers";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";
import { NotFoundArt } from "@/components/errors/not-found-art";

/**
 * Root 404 — reached when the path has no valid locale segment at all, so there
 * is no header or footer to render around it. Still branded, still offers a way
 * back into the collection.
 */
export default async function RootNotFound() {
  const header = (await headers()).get("x-dari-locale");
  const locale = isLocale(header) ? header : DEFAULT_LOCALE;

  return (
    <main className="flex-1">
      <NotFoundArt locale={locale} />
    </main>
  );
}
