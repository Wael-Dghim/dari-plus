/**
 * Generates supabase/seed.sql from src/server/data/seed.ts.
 *
 * One source of truth: the local file datasource and the Postgres seed are the
 * same rows, so switching backends cannot silently change the catalogue. Run
 * after editing the seed:
 *
 *   npm run gen:seed
 *
 * Executed with Node's type stripping — seed.ts imports only types, so no
 * bundler or path-alias resolution is involved.
 */

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  categories,
  colors,
  materials,
  productImages,
  productVariants,
  products,
  sizes,
} from "../src/server/data/seed.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "supabase", "seed.sql");

/** Postgres string literal, single quotes doubled. */
const s = (value) =>
  value === null || value === undefined ? "NULL" : `'${String(value).replace(/'/g, "''")}'`;

const n = (value) => (value === null || value === undefined ? "NULL" : String(value));
const b = (value) => (value ? "true" : "false");

/** Builds a multi-row INSERT with an upsert so the file is re-runnable. */
function insert(table, columns, rows, conflictKey = "id") {
  if (!rows.length) return "";

  const updates = columns
    .filter((c) => c !== conflictKey)
    .map((c) => `${c} = excluded.${c}`)
    .join(",\n    ");

  const values = rows.map((row) => `  (${row.join(", ")})`).join(",\n");

  return [
    `insert into ${table} (${columns.join(", ")}) values`,
    values,
    `on conflict (${conflictKey}) do update set`,
    `    ${updates};`,
    "",
  ].join("\n");
}

const chunks = [
  `-- ===========================================================================
-- DARI+ — catalogue seed
--
-- GENERATED FILE — do not edit by hand.
-- Source: src/server/data/seed.ts     Regenerate: npm run gen:seed
--
-- Apply after supabase/migrations/0001_init.sql. Safe to re-run: every insert
-- upserts on its primary key.
--
-- Prices are integers in millimes (1 TND = 1000 millimes).
-- ===========================================================================
`,
];

/* --- Categories ------------------------------------------------------------ */
chunks.push(
  insert(
    "categories",
    [
      "id", "slug", "name_fr", "name_ar", "tagline_fr", "tagline_ar",
      "description_fr", "description_ar", "image", "group_key", "sort_order", "active",
    ],
    categories.map((c) => [
      s(c.id), s(c.slug), s(c.name.fr), s(c.name.ar),
      s(c.tagline.fr), s(c.tagline.ar),
      s(c.description.fr), s(c.description.ar),
      s(c.image), s(c.group), n(c.sortOrder), b(c.active),
    ]),
  ),
);

/* --- Materials ------------------------------------------------------------- */
chunks.push(
  insert(
    "materials",
    ["id", "slug", "name_fr", "name_ar", "description_fr", "description_ar", "image", "active"],
    materials.map((m) => [
      s(m.id), s(m.slug), s(m.name.fr), s(m.name.ar),
      s(m.description.fr), s(m.description.ar), s(m.image), b(m.active),
    ]),
  ),
);

/* --- Sizes ----------------------------------------------------------------- */
chunks.push(
  insert(
    "sizes",
    ["id", "width_cm", "height_cm", "depth_cm", "label_fr", "label_ar",
     "price_adjustment", "sort_order", "active"],
    sizes.map((z) => [
      s(z.id), n(z.widthCm), n(z.heightCm), n(z.depthCm),
      s(z.label.fr), s(z.label.ar), n(z.priceAdjustment), n(z.sortOrder), b(z.active),
    ]),
  ),
);

/* --- Colours (before products: variants reference them) -------------------- */
chunks.push(
  insert(
    "colors",
    ["id", "slug", "name_fr", "name_ar", "hex", "image", "material_id", "sort_order", "active"],
    colors.map((c) => [
      s(c.id), s(c.slug), s(c.name.fr), s(c.name.ar), s(c.hex),
      s(c.image), s(c.materialId), n(c.sortOrder), b(c.active),
    ]),
  ),
);

/* --- Products -------------------------------------------------------------- */
chunks.push(
  insert(
    "products",
    ["id", "slug", "category_id", "name_fr", "name_ar",
     "short_description_fr", "short_description_ar",
     "description_fr", "description_ar", "craft_fr", "craft_ar",
     "base_price", "featured", "active", "made_to_order", "created_at", "updated_at"],
    products.map((p) => [
      s(p.id), s(p.slug), s(p.categoryId), s(p.name.fr), s(p.name.ar),
      s(p.shortDescription.fr), s(p.shortDescription.ar),
      s(p.description.fr), s(p.description.ar),
      s(p.craft.fr), s(p.craft.ar),
      n(p.basePrice), b(p.featured), b(p.active), b(p.madeToOrder),
      s(p.createdAt), s(p.updatedAt),
    ]),
  ),
);

/* --- Product ↔ material join ------------------------------------------------ */
const links = products.flatMap((p) =>
  p.materialIds.map((materialId) => [s(p.id), s(materialId)]),
);
chunks.push(
  [
    "insert into product_materials (product_id, material_id) values",
    links.map((row) => `  (${row.join(", ")})`).join(",\n"),
    "on conflict (product_id, material_id) do nothing;",
    "",
  ].join("\n"),
);

/* --- Images ---------------------------------------------------------------- */
chunks.push(
  insert(
    "product_images",
    ["id", "product_id", "url", "alt_fr", "alt_ar", "color_id", "sort_order"],
    productImages.map((i) => [
      s(i.id), s(i.productId), s(i.url), s(i.alt.fr), s(i.alt.ar),
      s(i.colorId), n(i.sortOrder),
    ]),
  ),
);

/* --- Variants -------------------------------------------------------------- */
chunks.push(
  insert(
    "product_variants",
    ["id", "product_id", "size_id", "color_id", "sku", "price", "stock", "available", "image"],
    productVariants.map((v) => [
      s(v.id), s(v.productId), s(v.sizeId), s(v.colorId), s(v.sku),
      n(v.price), n(v.stock), b(v.available), s(v.image),
    ]),
  ),
);

chunks.push(`-- ---------------------------------------------------------------------------
-- Demo customer
--
-- Deliberately omitted: the password digest is generated at runtime by
-- src/server/auth/password.ts, and committing a working credential to a file
-- that ships with the repository is how a demo account becomes a production
-- backdoor. Register through /compte/inscription instead.
-- ---------------------------------------------------------------------------
`);

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, chunks.join("\n"), "utf8");

console.log(
  `✓ supabase/seed.sql — ${categories.length} categories, ${materials.length} materials, ` +
    `${sizes.length} sizes, ${colors.length} colours, ${products.length} products, ` +
    `${productImages.length} images, ${productVariants.length} variants`,
);
