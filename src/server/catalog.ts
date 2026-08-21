import { cache } from "react";
import type {
  CatalogFacets,
  CatalogQuery,
  Category,
  Color,
  Locale,
  Material,
  Product,
  ProductCard,
  ProductDetail,
  ProductVariant,
  Size,
} from "@/lib/types";
import { getDataSource } from "@/server/db";
import type { CatalogSnapshot } from "@/server/db";

/** Deduped per request by React's cache — one snapshot per render pass. */
export const getCatalog = cache(async (): Promise<CatalogSnapshot> => {
  return getDataSource().getCatalog();
});

/* ==========================================================================
   Lookup helpers
   ========================================================================== */

interface Indexed {
  snapshot: CatalogSnapshot;
  categoryById: Map<string, Category>;
  colorById: Map<string, Color>;
  sizeById: Map<string, Size>;
  materialById: Map<string, Material>;
  variantsByProduct: Map<string, ProductVariant[]>;
}

const index = cache(async (): Promise<Indexed> => {
  const snapshot = await getCatalog();
  const variantsByProduct = new Map<string, ProductVariant[]>();
  for (const variant of snapshot.variants) {
    const list = variantsByProduct.get(variant.productId);
    if (list) list.push(variant);
    else variantsByProduct.set(variant.productId, [variant]);
  }
  return {
    snapshot,
    categoryById: new Map(snapshot.categories.map((c) => [c.id, c])),
    colorById: new Map(snapshot.colors.map((c) => [c.id, c])),
    sizeById: new Map(snapshot.sizes.map((s) => [s.id, s])),
    materialById: new Map(snapshot.materials.map((m) => [m.id, m])),
    variantsByProduct,
  };
});

export const getCategories = cache(async (): Promise<Category[]> => {
  const { snapshot } = await index();
  return snapshot.categories
    .filter((c) => c.active)
    .sort((a, b) => a.sortOrder - b.sortOrder);
});

export const getCategoryBySlug = cache(
  async (slug: string): Promise<Category | null> => {
    const categories = await getCategories();
    return categories.find((c) => c.slug === slug) ?? null;
  },
);

export const getMaterials = cache(async (): Promise<Material[]> => {
  const { snapshot } = await index();
  return snapshot.materials.filter((m) => m.active);
});

export const getColors = cache(async (): Promise<Color[]> => {
  const { snapshot } = await index();
  return snapshot.colors
    .filter((c) => c.active)
    .sort((a, b) => a.sortOrder - b.sortOrder);
});

/* ==========================================================================
   Pricing
   ========================================================================== */

/**
 * The advertised "from" price: the cheapest variant that can actually be
 * bought. Falls back to the cheapest offered variant when everything is out of
 * stock, so a sold-out product still shows a price rather than nothing.
 */
function fromPriceOf(variants: ProductVariant[], basePrice: number): number {
  if (!variants.length) return basePrice;
  const purchasable = variants.filter((v) => v.available && v.stock > 0);
  const pool = purchasable.length ? purchasable : variants;
  return pool.reduce((min, v) => (v.price < min ? v.price : min), pool[0].price);
}

/* ==========================================================================
   Card projection
   ========================================================================== */

function toCard(
  product: Product,
  idx: Indexed,
  preferredColorId?: string,
): ProductCard | null {
  const category = idx.categoryById.get(product.categoryId);
  if (!category) return null;

  const variants = idx.variantsByProduct.get(product.id) ?? [];
  const images = idx.snapshot.images
    .filter((i) => i.productId === product.id)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  // Colour order follows the catalogue's colour ordering, restricted to those
  // this product actually offers.
  const colorIds = new Set(variants.map((v) => v.colorId));
  const colors = idx.snapshot.colors
    .filter((c) => colorIds.has(c.id))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c) => ({ id: c.id, slug: c.slug, name: c.name, hex: c.hex, image: c.image }));

  const sizeIds = new Set(variants.map((v) => v.sizeId));
  const sizeLabels = idx.snapshot.sizes
    .filter((s) => sizeIds.has(s.id))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((s) => s.label);

  // When a colour filter is active the card leads with that colourway, so the
  // grid visually answers the filter the customer just applied.
  const lead =
    (preferredColorId && images.find((i) => i.colorId === preferredColorId)) ||
    images.find((i) => i.colorId !== null) ||
    images[0];

  const hover =
    images.find((i) => i.url.endsWith("-scene.svg")) ??
    images.find((i) => i.id !== lead?.id) ??
    null;

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    shortDescription: product.shortDescription,
    category: { id: category.id, slug: category.slug, name: category.name },
    image: lead?.url ?? "",
    hoverImage: hover?.url ?? null,
    fromPrice: fromPriceOf(variants, product.basePrice),
    colors,
    sizeLabels,
    featured: product.featured,
    madeToOrder: product.madeToOrder,
    inStock: variants.some((v) => v.available && v.stock > 0),
    createdAt: product.createdAt,
  };
}

/* ==========================================================================
   Querying
   ========================================================================== */

function matchesSearch(
  product: Product,
  card: ProductCard,
  materials: Material[],
  term: string,
): boolean {
  const haystack = [
    product.name.fr,
    product.name.ar,
    product.shortDescription.fr,
    product.shortDescription.ar,
    product.description.fr,
    product.description.ar,
    card.category.name.fr,
    card.category.name.ar,
    ...card.colors.flatMap((c) => [c.name.fr, c.name.ar]),
    ...materials.map((m) => m.name.fr),
    ...materials.map((m) => m.name.ar),
  ]
    .join(" ")
    .toLowerCase();

  // Every whitespace-separated token must appear — "table chêne" narrows.
  return term
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => haystack.includes(token));
}

export interface CatalogResult {
  products: ProductCard[];
  facets: CatalogFacets;
  total: number;
}

export const queryCatalog = cache(
  async (query: CatalogQuery = {}): Promise<CatalogResult> => {
    const idx = await index();
    const { snapshot } = idx;

    const activeProducts = snapshot.products.filter((p) => p.active);
    const preferredColorId = query.colors?.length
      ? snapshot.colors.find((c) => query.colors!.includes(c.slug))?.id
      : undefined;

    // Facet counts are computed against the *unfiltered* set so a customer can
    // always see what else is reachable; the counts reflect the catalogue, not
    // the current selection.
    const facetAccumulator = {
      categories: new Map<string, number>(),
      colors: new Map<string, number>(),
      materials: new Map<string, number>(),
      sizes: new Map<string, number>(),
    };
    let minPrice = Number.POSITIVE_INFINITY;
    let maxPrice = 0;

    const rows: { product: Product; card: ProductCard }[] = [];

    for (const product of activeProducts) {
      const card = toCard(product, idx, preferredColorId);
      if (!card) continue;

      const variants = idx.variantsByProduct.get(product.id) ?? [];
      const materialsOf = (snapshot.productMaterials[product.id] ?? [])
        .map((id) => idx.materialById.get(id))
        .filter((m): m is Material => Boolean(m));

      /* --- facet tallies --------------------------------------------------- */
      facetAccumulator.categories.set(
        product.categoryId,
        (facetAccumulator.categories.get(product.categoryId) ?? 0) + 1,
      );
      for (const colorId of new Set(variants.map((v) => v.colorId))) {
        facetAccumulator.colors.set(
          colorId,
          (facetAccumulator.colors.get(colorId) ?? 0) + 1,
        );
      }
      for (const material of materialsOf) {
        facetAccumulator.materials.set(
          material.id,
          (facetAccumulator.materials.get(material.id) ?? 0) + 1,
        );
      }
      for (const sizeId of new Set(variants.map((v) => v.sizeId))) {
        facetAccumulator.sizes.set(sizeId, (facetAccumulator.sizes.get(sizeId) ?? 0) + 1);
      }
      minPrice = Math.min(minPrice, card.fromPrice);
      maxPrice = Math.max(maxPrice, card.fromPrice);

      /* --- filters --------------------------------------------------------- */
      if (query.categories?.length && !query.categories.includes(card.category.slug)) {
        continue;
      }
      if (
        query.colors?.length &&
        !card.colors.some((c) => query.colors!.includes(c.slug))
      ) {
        continue;
      }
      if (
        query.materials?.length &&
        !materialsOf.some((m) => query.materials!.includes(m.slug))
      ) {
        continue;
      }
      if (query.sizes?.length) {
        const sizeIds = new Set(variants.map((v) => v.sizeId));
        const wanted = snapshot.sizes.filter((s) => query.sizes!.includes(s.id));
        if (!wanted.some((s) => sizeIds.has(s.id))) continue;
      }
      if (query.minPrice !== undefined && card.fromPrice < query.minPrice) continue;
      if (query.maxPrice !== undefined && card.fromPrice > query.maxPrice) continue;
      if (query.inStockOnly && !card.inStock) continue;
      if (query.search?.trim() && !matchesSearch(product, card, materialsOf, query.search)) {
        continue;
      }

      rows.push({ product, card });
    }

    /* --- sorting ----------------------------------------------------------- */
    const sort = query.sort ?? "relevance";
    rows.sort((a, b) => {
      switch (sort) {
        case "price_asc":
          return a.card.fromPrice - b.card.fromPrice;
        case "price_desc":
          return b.card.fromPrice - a.card.fromPrice;
        case "newest":
          return b.product.createdAt.localeCompare(a.product.createdAt);
        default:
          // Relevance: featured first, then in-stock, then newest. Deterministic,
          // so pagination and server/client renders agree.
          if (a.product.featured !== b.product.featured) {
            return Number(b.product.featured) - Number(a.product.featured);
          }
          if (a.card.inStock !== b.card.inStock) {
            return Number(b.card.inStock) - Number(a.card.inStock);
          }
          return b.product.createdAt.localeCompare(a.product.createdAt);
      }
    });

    const facets: CatalogFacets = {
      categories: snapshot.categories
        .filter((c) => facetAccumulator.categories.has(c.id))
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.name,
          count: facetAccumulator.categories.get(c.id) ?? 0,
        })),
      colors: snapshot.colors
        .filter((c) => facetAccumulator.colors.has(c.id))
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.name,
          hex: c.hex,
          count: facetAccumulator.colors.get(c.id) ?? 0,
        })),
      materials: snapshot.materials
        .filter((m) => facetAccumulator.materials.has(m.id))
        .map((m) => ({
          id: m.id,
          slug: m.slug,
          name: m.name,
          count: facetAccumulator.materials.get(m.id) ?? 0,
        })),
      sizes: snapshot.sizes
        .filter((s) => facetAccumulator.sizes.has(s.id))
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((s) => ({
          id: s.id,
          label: s.label,
          count: facetAccumulator.sizes.get(s.id) ?? 0,
        })),
      priceRange: {
        min: Number.isFinite(minPrice) ? minPrice : 0,
        max: maxPrice,
      },
    };

    return { products: rows.map((r) => r.card), facets, total: rows.length };
  },
);

/* ==========================================================================
   Product detail
   ========================================================================== */

export const getProductBySlug = cache(
  async (slug: string): Promise<ProductDetail | null> => {
    const idx = await index();
    const { snapshot } = idx;

    const product = snapshot.products.find((p) => p.slug === slug && p.active);
    if (!product) return null;

    const category = idx.categoryById.get(product.categoryId);
    if (!category) return null;

    const variants = idx.variantsByProduct.get(product.id) ?? [];

    const colorIds = new Set(variants.map((v) => v.colorId));
    const sizeIds = new Set(variants.map((v) => v.sizeId));

    return {
      ...product,
      category,
      images: snapshot.images
        .filter((i) => i.productId === product.id)
        .sort((a, b) => a.sortOrder - b.sortOrder),
      sizes: snapshot.sizes
        .filter((s) => sizeIds.has(s.id))
        .sort((a, b) => a.sortOrder - b.sortOrder),
      colors: snapshot.colors
        .filter((c) => colorIds.has(c.id))
        .sort((a, b) => a.sortOrder - b.sortOrder),
      variants,
      materials: (snapshot.productMaterials[product.id] ?? [])
        .map((id) => idx.materialById.get(id))
        .filter((m): m is Material => Boolean(m)),
      fromPrice: fromPriceOf(variants, product.basePrice),
    };
  },
);

/** Every slug, for `generateStaticParams`. */
export const getAllProductSlugs = cache(async (): Promise<string[]> => {
  const { snapshot } = await index();
  return snapshot.products.filter((p) => p.active).map((p) => p.slug);
});

export const getFeaturedProducts = cache(
  async (limit = 6): Promise<ProductCard[]> => {
    const idx = await index();
    return idx.snapshot.products
      .filter((p) => p.active && p.featured)
      .map((p) => toCard(p, idx))
      .filter((c): c is ProductCard => Boolean(c))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  },
);

/** Other pieces in the same category, for the detail page's closing row. */
export const getRelatedProducts = cache(
  async (productId: string, limit = 4): Promise<ProductCard[]> => {
    const idx = await index();
    const product = idx.snapshot.products.find((p) => p.id === productId);
    if (!product) return [];

    const sameCategory = idx.snapshot.products.filter(
      (p) => p.active && p.id !== productId && p.categoryId === product.categoryId,
    );
    // Backfill from the rest of the catalogue so the row is never half-empty.
    const others = idx.snapshot.products.filter(
      (p) => p.active && p.id !== productId && p.categoryId !== product.categoryId,
    );

    return [...sameCategory, ...others]
      .slice(0, limit)
      .map((p) => toCard(p, idx))
      .filter((c): c is ProductCard => Boolean(c));
  },
);

/** Cards for one category — used by the homepage collection sections. */
export const getProductsByCategory = cache(
  async (categorySlug: string, limit = 8): Promise<ProductCard[]> => {
    const idx = await index();
    const category = idx.snapshot.categories.find((c) => c.slug === categorySlug);
    if (!category) return [];

    return idx.snapshot.products
      .filter((p) => p.active && p.categoryId === category.id)
      .map((p) => toCard(p, idx))
      .filter((c): c is ProductCard => Boolean(c))
      .slice(0, limit);
  },
);

/* ==========================================================================
   Variant resolution — the authority for what a line actually costs
   ========================================================================== */

export interface ResolvedVariant {
  variant: ProductVariant;
  product: Product;
  category: Category;
  size: Size;
  color: Color;
  image: string;
}

/**
 * Resolves variant ids to full records. Anything the client sends goes through
 * here before a price is ever trusted: unknown ids simply don't come back.
 */
export async function resolveVariants(
  variantIds: string[],
): Promise<Map<string, ResolvedVariant>> {
  const idx = await index();
  const { snapshot } = idx;
  const wanted = new Set(variantIds);
  const out = new Map<string, ResolvedVariant>();

  for (const variant of snapshot.variants) {
    if (!wanted.has(variant.id)) continue;

    const product = snapshot.products.find((p) => p.id === variant.productId);
    if (!product || !product.active) continue;

    const category = idx.categoryById.get(product.categoryId);
    const size = idx.sizeById.get(variant.sizeId);
    const color = idx.colorById.get(variant.colorId);
    if (!category || !size || !color) continue;

    const image =
      variant.image ??
      snapshot.images.find(
        (i) => i.productId === product.id && i.colorId === variant.colorId,
      )?.url ??
      snapshot.images.find((i) => i.productId === product.id)?.url ??
      "";

    out.set(variant.id, { variant, product, category, size, color, image });
  }

  return out;
}

/** Locale-aware label used in order snapshots and cart lines. */
export function localizedOrEmpty(
  value: { fr: string; ar: string } | undefined,
  locale: Locale,
): string {
  if (!value) return "";
  return value[locale] || value.fr;
}
