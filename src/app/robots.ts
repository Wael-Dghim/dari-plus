import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/**
 * Crawl rules.
 *
 * Everything commercial is open. What's disallowed is either private (account,
 * order confirmations), per-visitor and therefore meaningless in an index
 * (cart, checkout), or a duplicate-content trap: the catalogue's filter
 * parameters generate a combinatorial number of URLs that all resolve to
 * subsets of one page, so the crawler is pointed at `/produits` itself.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/fr/panier",
          "/ar/panier",
          "/fr/commande",
          "/ar/commande",
          "/fr/compte",
          "/ar/compte",
          "/*?q=",
          "/*?categorie=",
          "/*?couleur=",
          "/*?matiere=",
          "/*?taille=",
          "/*?tri=",
        ],
      },
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
