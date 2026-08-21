import { ImageResponse } from "next/og";
import { getDictionary, resolveLocale } from "@/i18n";
import { ogFontFamily, ogFonts } from "@/lib/og-fonts";

/**
 * Social share image.
 *
 * Rendered as a real PNG rather than pointing at one of the site's SVGs —
 * Facebook, LinkedIn, WhatsApp and X all refuse SVG for Open Graph, so an SVG
 * share card silently degrades to no image at all.
 *
 * Generated per locale, so an Arabic link previews in Arabic. The composition
 * is drawn with layout primitives (Satori supports a flexbox subset, no
 * external assets) and uses the brand palette directly.
 */

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "DARI+ — Mobilier contemporain & sur mesure";

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);
  const rtl = locale === "ar";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#f5f2ec",
          padding: "72px 80px",
          position: "relative",
          direction: rtl ? "rtl" : "ltr",
          fontFamily: ogFontFamily(locale),
        }}
      >
        {/* Warm light falling from the upper corner. */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(900px 520px at 78% -8%, rgba(156,124,74,0.20), rgba(245,242,236,0) 70%)",
            display: "flex",
          }}
        />

        {/* Ink band along the bottom edge, echoing the site's dark sections. */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 14,
            backgroundColor: "#16130f",
            display: "flex",
          }}
        />

        {/* --- Wordmark ------------------------------------------------- */}
        <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
          <span
            style={{
              fontSize: 40,
              letterSpacing: 14,
              color: "#16130f",
              fontWeight: 400,
            }}
          >
            DARI
          </span>
          <span style={{ fontSize: 34, color: "#9c7c4a", fontWeight: 400 }}>+</span>
        </div>

        {/* --- Headline --------------------------------------------------- */}
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 900 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              marginBottom: 28,
            }}
          >
            <span
              style={{
                fontSize: 19,
                letterSpacing: rtl ? 0 : 6,
                textTransform: rtl ? "none" : "uppercase",
                color: "#9c7c4a",
              }}
            >
              {dict.home.heroEyebrow}
            </span>
            <span style={{ width: 72, height: 1, backgroundColor: "#c8bdad", display: "flex" }} />
          </div>

          <div
            style={{
              fontSize: 74,
              lineHeight: 1.08,
              color: "#16130f",
              fontWeight: 400,
              letterSpacing: rtl ? 0 : -1.5,
            }}
          >
            {dict.home.heroTitle}
          </div>

          <div
            style={{
              fontSize: 27,
              lineHeight: 1.5,
              color: "#6d6459",
              marginTop: 26,
              maxWidth: 720,
            }}
          >
            {dict.home.heroBody}
          </div>
        </div>

        {/* --- Footer line ------------------------------------------------ */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            borderTop: "1px solid #ded6ca",
            paddingTop: 26,
          }}
        >
          <span style={{ fontSize: 21, color: "#6d6459" }}>{dict.brand.tagline}</span>
          <span style={{ fontSize: 21, color: "#9a9187", letterSpacing: 2 }}>
            dariplus.tn — {dict.brand.city}
          </span>
        </div>
      </div>
    ),
    { ...size, fonts: await ogFonts(locale) },
  );
}
