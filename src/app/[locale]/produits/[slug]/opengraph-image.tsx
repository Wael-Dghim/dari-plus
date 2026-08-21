import { ImageResponse } from "next/og";
import { formatPrice } from "@/lib/format";
import { getDictionary, pick, resolveLocale } from "@/i18n";
import { getProductBySlug } from "@/server/catalog";
import { ogFontFamily, ogFonts } from "@/lib/og-fonts";

/**
 * Per-product social card, rendered as PNG.
 *
 * Composed rather than photographic: the catalogue's imagery is SVG, which
 * Satori can rasterise but which would need to be inlined and re-scaled per
 * share. A typographic card carries the two things a shared link actually needs
 * — what the piece is called and what it costs — and it stays legible at the
 * thumbnail size these previews are usually seen at.
 */

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export async function generateImageMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  const locale = resolveLocale(raw);
  const product = await getProductBySlug(slug);

  return [
    {
      id: "card",
      size,
      contentType,
      alt: product ? `${pick(product.name, locale)} — DARI+` : "DARI+",
    },
  ];
}

export default async function ProductOgImage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  const locale = resolveLocale(raw);
  const dict = getDictionary(locale);
  const product = await getProductBySlug(slug);
  const rtl = locale === "ar";

  const name = product ? pick(product.name, locale) : "DARI+";
  const category = product ? pick(product.category.name, locale) : "";
  const blurb = product ? pick(product.shortDescription, locale) : dict.brand.tagline;
  const price = product ? formatPrice(product.fromPrice, locale) : "";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          backgroundColor: "#f5f2ec",
          direction: rtl ? "rtl" : "ltr",
          fontFamily: ogFontFamily(locale),
        }}
      >
        {/* --- Text column ---------------------------------------------- */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "64px 60px",
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 9 }}>
            <span style={{ fontSize: 32, letterSpacing: 11, color: "#16130f" }}>DARI</span>
            <span style={{ fontSize: 27, color: "#9c7c4a" }}>+</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <span
              style={{
                fontSize: 18,
                letterSpacing: rtl ? 0 : 5,
                textTransform: rtl ? "none" : "uppercase",
                color: "#9c7c4a",
                marginBottom: 20,
              }}
            >
              {category}
            </span>

            <span
              style={{
                fontSize: 78,
                lineHeight: 1.05,
                color: "#16130f",
                letterSpacing: rtl ? 0 : -2,
              }}
            >
              {name}
            </span>

            <span
              style={{
                fontSize: 25,
                lineHeight: 1.5,
                color: "#6d6459",
                marginTop: 22,
                maxWidth: 520,
              }}
            >
              {blurb}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              borderTop: "1px solid #ded6ca",
              paddingTop: 24,
            }}
          >
            <span style={{ fontSize: 17, color: "#9a9187" }}>{dict.common.from}</span>
            <span style={{ fontSize: 34, color: "#16130f" }}>{price}</span>
          </div>
        </div>

        {/* --- Material panel -------------------------------------------- */}
        <div
          style={{
            width: 420,
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-end",
            backgroundColor: "#16130f",
            padding: 44,
            position: "relative",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              background:
                "radial-gradient(420px 340px at 30% 22%, rgba(195,168,120,0.34), rgba(22,19,15,0) 72%)",
            }}
          />

          {/* Colourway strip — the finishes this piece is offered in. */}
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {(product?.colors ?? []).slice(0, 4).map((color) => (
              <div
                key={color.id}
                style={{ display: "flex", alignItems: "center", gap: 16 }}
              >
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    backgroundColor: color.hex,
                    border: "1px solid rgba(245,242,236,0.28)",
                    display: "flex",
                  }}
                />
                <span style={{ fontSize: 19, color: "rgba(245,242,236,0.74)" }}>
                  {pick(color.name, locale)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: await ogFonts(locale) },
  );
}
