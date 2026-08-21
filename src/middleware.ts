import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, LOCALES, LOCALE_COOKIE, isLocale } from "@/i18n/config";
import type { Locale } from "@/lib/types";

/**
 * Locale routing.
 *
 * Every page lives under `/{locale}/…`. This redirects unprefixed paths to the
 * visitor's language — the persisted cookie first, then `Accept-Language`,
 * then French — and forwards the resolved locale to the root layout as a
 * request header so `<html lang>` and `dir` are correct on the very first byte
 * rather than being corrected after hydration.
 */

const PUBLIC_FILE = /\.(?:svg|png|jpe?g|webp|avif|ico|txt|xml|webmanifest|woff2?)$/i;
const LOCALE_HEADER = "x-dari-locale";

function detectLocale(request: NextRequest): Locale {
  const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
  if (isLocale(cookie)) return cookie;

  // Parse `Accept-Language` by q-value rather than taking the first tag: a
  // browser sending "fr;q=0.4, ar;q=0.9" prefers Arabic.
  const header = request.headers.get("accept-language");
  if (header) {
    const ranked = header
      .split(",")
      .map((part) => {
        const [tag, ...params] = part.trim().split(";");
        const q = params.find((p) => p.trim().startsWith("q="));
        return {
          tag: tag.trim().toLowerCase(),
          q: q ? Number.parseFloat(q.split("=")[1]) || 0 : 1,
        };
      })
      .sort((a, b) => b.q - a.q);

    for (const { tag } of ranked) {
      const base = tag.split("-")[0];
      if (isLocale(base)) return base;
    }
  }

  return DEFAULT_LOCALE;
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    PUBLIC_FILE.test(pathname)
  ) {
    return NextResponse.next();
  }

  const segments = pathname.split("/").filter(Boolean);
  const first = segments[0];

  if (isLocale(first)) {
    // Already localised — pass the locale down to the root layout.
    const headers = new Headers(request.headers);
    headers.set(LOCALE_HEADER, first);
    return NextResponse.next({ request: { headers } });
  }

  const locale = detectLocale(request);
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  url.search = search;

  const response = NextResponse.redirect(url);
  // Remember the resolution so the negotiation only happens once.
  response.cookies.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  return response;
}

export const config = {
  matcher: [
    // Everything except Next internals, the API and files with an extension.
    "/((?!_next/static|_next/image|api|favicon.ico|images|.*\\..*).*)",
  ],
};

export { LOCALE_HEADER, LOCALES };
