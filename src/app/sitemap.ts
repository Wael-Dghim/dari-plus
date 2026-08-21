import type { MetadataRoute } from "next";
import { LOCALES } from "@/i18n/config";
import { getAllProductSlugs, getCategories } from "@/server/catalog";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/**
 * Sitemap.
 *
 * Every public route is emitted once per locale, and each entry carries
 * `alternates.languages` so search engines pair the French and Arabic versions
 * as translations rather than treating them as duplicates.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [slugs, categories] = await Promise.all([getAllProductSlugs(), getCategories()]);

  const now = new Date();

  /** Builds one entry per locale, cross-linked to its counterpart. */
  const entry = (
    path: string,
    priority: number,
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"],
  ): MetadataRoute.Sitemap =>
    LOCALES.map((locale) => ({
      url: `${SITE}/${locale}${path}`,
      lastModified: now,
      changeFrequency,
      priority,
      alternates: {
        languages: Object.fromEntries(
          LOCALES.map((other) => [
            other === "ar" ? "ar-TN" : "fr-TN",
            `${SITE}/${other}${path}`,
          ]),
        ),
      },
    }));

  return [
    ...entry("", 1, "weekly"),
    ...entry("/produits", 0.9, "daily"),
    ...entry("/demande-devis", 0.8, "monthly"),
    ...entry("/savoir-faire", 0.7, "monthly"),
    ...entry("/realisations", 0.7, "monthly"),
    ...entry("/confidentialite", 0.3, "yearly"),

    // Category landing views — real, linkable subsets of the catalogue.
    ...categories.flatMap((category) =>
      entry(`/produits?categorie=${category.slug}`, 0.7, "weekly"),
    ),

    ...slugs.flatMap((slug) => entry(`/produits/${slug}`, 0.8, "weekly")),
  ];
}
