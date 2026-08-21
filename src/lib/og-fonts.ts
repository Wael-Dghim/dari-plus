import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Locale } from "@/lib/types";

/**
 * Fonts for Open Graph image generation.
 *
 * Satori (which powers `next/og`) ships a Latin-only fallback. Handed Arabic
 * text it fails outright — the shaper hits an OpenType substitution it doesn't
 * implement — so an Arabic share card must be given a real Arabic face, or the
 * route 500s and the link previews with no image at all.
 *
 * IBM Plex Sans Arabic is the same face the Arabic UI uses, and it carries a
 * full Latin set, so one file covers the mixed Latin/Arabic content on the card
 * (brand name, prices, dimensions) without a second fallback.
 *
 * The file lives in `public/` and is read from disk rather than imported.
 * `new URL('...', import.meta.url)` is the pattern the docs suggest, but the
 * bundler rewrites it to a `/_next/static/media/...` path string, which `fetch`
 * cannot resolve server-side. `public/` is copied verbatim into every
 * deployment target, so a plain read is the dependable option.
 */

const FONT_PATH = join(process.cwd(), "public", "fonts", "ibm-plex-sans-arabic-400.ttf");

let cached: Buffer | null = null;

async function loadArabicFont(): Promise<Buffer> {
  if (cached) return cached;
  const data = await readFile(FONT_PATH);
  cached = data;
  return data;
}

export interface OgFont {
  name: string;
  data: Buffer;
  weight: 400;
  style: "normal";
}

/**
 * Font set for a locale. French uses Satori's built-in Latin fallback, which is
 * perfectly serviceable at these sizes; only Arabic needs the explicit face.
 *
 * Returns `undefined` if the font can't be read, so a missing file degrades to
 * a Latin-only card rather than taking the whole route down.
 */
export async function ogFonts(locale: Locale): Promise<OgFont[] | undefined> {
  if (locale !== "ar") return undefined;

  try {
    return [
      {
        name: "IBM Plex Sans Arabic",
        data: await loadArabicFont(),
        weight: 400,
        style: "normal",
      },
    ];
  } catch {
    return undefined;
  }
}

/** Font family stack to apply on the card root for a given locale. */
export function ogFontFamily(locale: Locale): string | undefined {
  return locale === "ar" ? "IBM Plex Sans Arabic" : undefined;
}
