import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Amiri, Cormorant_Garamond, IBM_Plex_Sans_Arabic, Jost } from "next/font/google";
import { DEFAULT_LOCALE, dirOf, htmlLang, isLocale } from "@/i18n/config";
import "./globals.css";

/**
 * Type system.
 *
 * Two pairings, one per script, rather than one font stretched across both.
 *
 *   Latin  — Cormorant Garamond (display) + Jost (UI). A high-contrast
 *            garalde against a geometric grotesque: the pairing European
 *            furniture houses have used for decades.
 *   Arabic — Amiri (display) + IBM Plex Sans Arabic (UI). Amiri is a proper
 *            Naskh with real calligraphic weight, so Arabic headlines carry
 *            the same authority as the French ones instead of reading as a
 *            fallback.
 */

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "latin-ext"],
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
  variable: "--font-display-latin",
  display: "swap",
});

const jost = Jost({
  subsets: ["latin", "latin-ext"],
  weight: ["300", "400", "500"],
  variable: "--font-sans-latin",
  display: "swap",
});

const amiri = Amiri({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-display-arabic",
  display: "swap",
});

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-sans-arabic",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "DARI+", template: "%s" },
  // Icons come from src/app/icon.svg via the file convention — Next serves and
  // links it automatically, and answers the browser's /favicon.ico probe.
  applicationName: "DARI+",
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f2ec" },
    { media: "(prefers-color-scheme: dark)", color: "#16130f" },
  ],
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  // The hero and drawers rely on precise viewport units; letting the page zoom
  // is still allowed, it just doesn't start zoomed.
  maximumScale: 5,
};

/**
 * The locale is resolved in middleware and forwarded as a request header, so
 * `lang` and `dir` are correct in the initial HTML. Reading a header makes this
 * layout dynamic — which the app is regardless, since the header renders a
 * live cart count from the request's cookies.
 */
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const requestHeaders = await headers();
  const header = requestHeaders.get("x-dari-locale");
  const locale = isLocale(header) ? header : DEFAULT_LOCALE;

  return (
    <html
      lang={htmlLang(locale)}
      dir={dirOf(locale)}
      className={`${cormorant.variable} ${jost.variable} ${amiri.variable} ${plexArabic.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/*
          Reveals start at opacity 0 and are switched on by an
          IntersectionObserver. With JS unavailable that observer never runs and
          the whole page renders blank. This forces every reveal to its final
          state so the content is always readable — the animation is an
          enhancement, never a precondition for seeing the site.
        */}
        <noscript>
          <style>{`
            [data-reveal]{opacity:1!important;transform:none!important}
            [data-reveal-mask]{clip-path:none!important}
            [data-reveal-rule]{transform:scaleX(1)!important}
          `}</style>
        </noscript>
      </head>
      {/*
        suppressHydrationWarning on <body> covers attributes injected before
        React hydrates — password managers, translation and dark-mode
        extensions all write onto <body>, and React reports the difference as a
        mismatch it "won't patch up".

        This is scoped, not a blanket silencer: the flag applies to this
        element's own attributes only and does not extend to descendants, so a
        genuine mismatch anywhere in the tree is still reported.
      */}
      <body
        suppressHydrationWarning
        className="texture-grain flex min-h-dvh flex-col bg-paper antialiased"
      >
        {children}
      </body>
    </html>
  );
}
