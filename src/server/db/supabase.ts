/**
 * Supabase / PostgreSQL datasource.
 *
 * Activated when NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are
 * both set. Apply supabase/migrations/0001_init.sql then supabase/seed.sql
 * first — the schema there is the authority for every column named below.
 *
 * The service role key bypasses RLS, so this module must only ever be imported
 * from server code. Ownership checks live in the service layer above it
 * (src/server/orders.ts, src/server/account.ts), which is where the session is
 * known.
 *
 * NOTE: this driver mirrors the local one row-for-row but has not been executed
 * against a live project in this build — no credentials were available. Treat
 * the first deploy as the integration test.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  Address,
  Category,
  Color,
  Customer,
  Localized,
  Material,
  Order,
  OrderItem,
  Product,
  ProductImage,
  ProductVariant,
  QuoteRequest,
  Size,
} from "@/lib/types";
import type { CatalogSnapshot, DataSource } from "./types";

/* ==========================================================================
   Row shapes — the `*_fr` / `*_ar` pairs the schema stores
   ========================================================================== */

type Row = Record<string, unknown>;

const loc = (row: Row, field: string): Localized => ({
  fr: (row[`${field}_fr`] as string) ?? "",
  ar: (row[`${field}_ar`] as string) ?? "",
});

/* ==========================================================================
   Mappers
   ========================================================================== */

const toCategory = (r: Row): Category => ({
  id: r.id as string,
  slug: r.slug as string,
  name: loc(r, "name"),
  tagline: loc(r, "tagline"),
  description: loc(r, "description"),
  image: (r.image as string) ?? "",
  group: (r.group_key as Category["group"]) ?? "mobilier",
  sortOrder: (r.sort_order as number) ?? 0,
  active: (r.active as boolean) ?? true,
});

const toMaterial = (r: Row): Material => ({
  id: r.id as string,
  slug: r.slug as string,
  name: loc(r, "name"),
  description: loc(r, "description"),
  image: (r.image as string) ?? "",
  active: (r.active as boolean) ?? true,
});

const toSize = (r: Row): Size => ({
  id: r.id as string,
  widthCm: Number(r.width_cm),
  heightCm: Number(r.height_cm),
  depthCm: r.depth_cm === null ? null : Number(r.depth_cm),
  label: loc(r, "label"),
  priceAdjustment: Number(r.price_adjustment ?? 0),
  sortOrder: (r.sort_order as number) ?? 0,
  active: (r.active as boolean) ?? true,
});

const toColor = (r: Row): Color => ({
  id: r.id as string,
  slug: r.slug as string,
  name: loc(r, "name"),
  hex: (r.hex as string) ?? "#000000",
  image: (r.image as string) ?? null,
  materialId: (r.material_id as string) ?? null,
  sortOrder: (r.sort_order as number) ?? 0,
  active: (r.active as boolean) ?? true,
});

const toImage = (r: Row): ProductImage => ({
  id: r.id as string,
  productId: r.product_id as string,
  url: r.url as string,
  alt: loc(r, "alt"),
  colorId: (r.color_id as string) ?? null,
  sortOrder: (r.sort_order as number) ?? 0,
});

const toVariant = (r: Row): ProductVariant => ({
  id: r.id as string,
  productId: r.product_id as string,
  sizeId: r.size_id as string,
  colorId: r.color_id as string,
  sku: r.sku as string,
  price: Number(r.price),
  stock: Number(r.stock ?? 0),
  available: (r.available as boolean) ?? true,
  image: (r.image as string) ?? null,
});

const toProduct = (r: Row): Product => ({
  id: r.id as string,
  slug: r.slug as string,
  categoryId: r.category_id as string,
  name: loc(r, "name"),
  shortDescription: loc(r, "short_description"),
  description: loc(r, "description"),
  craft: loc(r, "craft"),
  basePrice: Number(r.base_price),
  materialIds: [],
  featured: (r.featured as boolean) ?? false,
  active: (r.active as boolean) ?? true,
  madeToOrder: (r.made_to_order as boolean) ?? false,
  createdAt: r.created_at as string,
  updatedAt: r.updated_at as string,
});

const toCustomer = (r: Row): Customer => ({
  id: r.id as string,
  email: r.email as string,
  firstName: r.first_name as string,
  lastName: r.last_name as string,
  phone: (r.phone as string) ?? null,
  passwordHash: r.password_hash as string,
  createdAt: r.created_at as string,
  updatedAt: r.updated_at as string,
});

const toAddress = (r: Row): Address => ({
  id: r.id as string,
  customerId: r.customer_id as string,
  label: r.label as string,
  street: r.street as string,
  city: r.city as string,
  postalCode: r.postal_code as string,
  country: r.country as string,
  isDefault: (r.is_default as boolean) ?? false,
  createdAt: r.created_at as string,
});

const toOrderItem = (r: Row): OrderItem => ({
  id: r.id as string,
  orderId: r.order_id as string,
  variantId: r.variant_id as string,
  productId: r.product_id as string,
  productName: loc(r, "product_name"),
  sizeLabel: loc(r, "size_label"),
  colorName: loc(r, "color_name"),
  sku: r.sku as string,
  image: (r.image as string) ?? "",
  unitPrice: Number(r.unit_price),
  quantity: Number(r.quantity),
  lineTotal: Number(r.line_total),
});

const toOrder = (r: Row): Order => ({
  id: r.id as string,
  reference: r.reference as string,
  customerId: (r.customer_id as string) ?? null,
  status: r.status as Order["status"],
  paymentStatus: r.payment_status as Order["paymentStatus"],
  subtotal: Number(r.subtotal),
  shipping: Number(r.shipping),
  total: Number(r.total),
  currency: "TND",
  customerSnapshot: r.customer_snapshot as Order["customerSnapshot"],
  shippingSnapshot: r.shipping_snapshot as Order["shippingSnapshot"],
  paymentProvider: (r.payment_provider as string) ?? "offline",
  paymentIntentId: (r.payment_intent_id as string) ?? null,
  accessToken: r.access_token as string,
  locale: (r.locale as Order["locale"]) ?? "fr",
  items: Array.isArray(r.order_items) ? (r.order_items as Row[]).map(toOrderItem) : [],
  createdAt: r.created_at as string,
  updatedAt: r.updated_at as string,
});

const toQuote = (r: Row): QuoteRequest => ({
  id: r.id as string,
  reference: r.reference as string,
  productId: (r.product_id as string) ?? null,
  categoryId: (r.category_id as string) ?? null,
  width: r.width === null ? null : Number(r.width),
  height: r.height === null ? null : Number(r.height),
  depth: r.depth === null ? null : Number(r.depth),
  unit: (r.unit as QuoteRequest["unit"]) ?? "cm",
  colorId: (r.color_id as string) ?? null,
  customColor: (r.custom_color as string) ?? null,
  materialId: (r.material_id as string) ?? null,
  finish: (r.finish as string) ?? null,
  quantity: Number(r.quantity ?? 1),
  message: (r.message as string) ?? "",
  attachments: (r.attachments as QuoteRequest["attachments"]) ?? [],
  customerName: r.customer_name as string,
  customerEmail: r.customer_email as string,
  customerPhone: (r.customer_phone as string) ?? "",
  company: (r.company as string) ?? null,
  city: (r.city as string) ?? null,
  status: (r.status as QuoteRequest["status"]) ?? "pending",
  locale: (r.locale as QuoteRequest["locale"]) ?? "fr",
  createdAt: r.created_at as string,
  updatedAt: r.updated_at as string,
});

/* ==========================================================================
   Serialisers (domain → row)
   ========================================================================== */

const fromLoc = (field: string, value: Localized) => ({
  [`${field}_fr`]: value.fr,
  [`${field}_ar`]: value.ar,
});

/* ==========================================================================
   Driver
   ========================================================================== */

export function createSupabaseDataSource(
  url: string,
  serviceKey: string,
): DataSource {
  const db: SupabaseClient = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  /** Throws with the Postgres message so failures surface as real errors. */
  function unwrap<T>(res: { data: T | null; error: { message: string } | null }): T {
    if (res.error) throw new Error(`supabase: ${res.error.message}`);
    return res.data as T;
  }

  let catalogCache: { value: CatalogSnapshot; at: number } | null = null;
  const CATALOG_TTL_MS = 60_000;

  return {
    name: "supabase",

    async getCatalog() {
      if (catalogCache && Date.now() - catalogCache.at < CATALOG_TTL_MS) {
        return catalogCache.value;
      }

      const [cats, mats, cols, szs, prods, imgs, vars, links] = await Promise.all([
        db.from("categories").select("*").eq("active", true).order("sort_order"),
        db.from("materials").select("*").eq("active", true),
        db.from("colors").select("*").eq("active", true).order("sort_order"),
        db.from("sizes").select("*").eq("active", true).order("sort_order"),
        db.from("products").select("*").eq("active", true),
        db.from("product_images").select("*").order("sort_order"),
        db.from("product_variants").select("*"),
        db.from("product_materials").select("product_id, material_id"),
      ]);

      const productMaterials: Record<string, string[]> = {};
      for (const link of unwrap<Row[]>(links)) {
        const pid = link.product_id as string;
        (productMaterials[pid] ??= []).push(link.material_id as string);
      }

      const products = unwrap<Row[]>(prods).map((r) => {
        const p = toProduct(r);
        p.materialIds = productMaterials[p.id] ?? [];
        return p;
      });

      const snapshot: CatalogSnapshot = {
        categories: unwrap<Row[]>(cats).map(toCategory),
        materials: unwrap<Row[]>(mats).map(toMaterial),
        colors: unwrap<Row[]>(cols).map(toColor),
        sizes: unwrap<Row[]>(szs).map(toSize),
        products,
        images: unwrap<Row[]>(imgs).map(toImage),
        variants: unwrap<Row[]>(vars).map(toVariant),
        productMaterials,
      };

      catalogCache = { value: snapshot, at: Date.now() };
      return snapshot;
    },

    /* --- Customers ------------------------------------------------------- */
    async findCustomerByEmail(email) {
      const res = await db
        .from("customers")
        .select("*")
        .ilike("email", email.trim())
        .maybeSingle();
      const row = unwrap<Row | null>(res);
      return row ? toCustomer(row) : null;
    },

    async findCustomerById(id) {
      const res = await db.from("customers").select("*").eq("id", id).maybeSingle();
      const row = unwrap<Row | null>(res);
      return row ? toCustomer(row) : null;
    },

    async createCustomer(customer) {
      const res = await db
        .from("customers")
        .insert({
          id: customer.id,
          email: customer.email,
          first_name: customer.firstName,
          last_name: customer.lastName,
          phone: customer.phone,
          password_hash: customer.passwordHash,
          created_at: customer.createdAt,
          updated_at: customer.updatedAt,
        })
        .select()
        .single();
      return toCustomer(unwrap<Row>(res));
    },

    async updateCustomer(id, patch) {
      const row: Row = { updated_at: new Date().toISOString() };
      if (patch.firstName !== undefined) row.first_name = patch.firstName;
      if (patch.lastName !== undefined) row.last_name = patch.lastName;
      if (patch.phone !== undefined) row.phone = patch.phone;
      if (patch.email !== undefined) row.email = patch.email;
      if (patch.passwordHash !== undefined) row.password_hash = patch.passwordHash;

      const res = await db
        .from("customers")
        .update(row)
        .eq("id", id)
        .select()
        .maybeSingle();
      const updated = unwrap<Row | null>(res);
      return updated ? toCustomer(updated) : null;
    },

    /* --- Addresses ------------------------------------------------------- */
    async listAddresses(customerId) {
      const res = await db
        .from("addresses")
        .select("*")
        .eq("customer_id", customerId)
        .order("is_default", { ascending: false });
      return unwrap<Row[]>(res).map(toAddress);
    },

    async createAddress(address) {
      if (address.isDefault) {
        await db
          .from("addresses")
          .update({ is_default: false })
          .eq("customer_id", address.customerId);
      }
      const res = await db
        .from("addresses")
        .insert({
          id: address.id,
          customer_id: address.customerId,
          label: address.label,
          street: address.street,
          city: address.city,
          postal_code: address.postalCode,
          country: address.country,
          is_default: address.isDefault,
          created_at: address.createdAt,
        })
        .select()
        .single();
      return toAddress(unwrap<Row>(res));
    },

    async deleteAddress(customerId, addressId) {
      const res = await db
        .from("addresses")
        .delete()
        .eq("id", addressId)
        .eq("customer_id", customerId)
        .select("id");
      return unwrap<Row[]>(res).length > 0;
    },

    async setDefaultAddress(customerId, addressId) {
      await db
        .from("addresses")
        .update({ is_default: false })
        .eq("customer_id", customerId);
      const res = await db
        .from("addresses")
        .update({ is_default: true })
        .eq("id", addressId)
        .eq("customer_id", customerId)
        .select("id");
      return unwrap<Row[]>(res).length > 0;
    },

    /* --- Orders ---------------------------------------------------------- */
    async createOrder(order) {
      const res = await db
        .from("orders")
        .insert({
          id: order.id,
          reference: order.reference,
          customer_id: order.customerId,
          status: order.status,
          payment_status: order.paymentStatus,
          subtotal: order.subtotal,
          shipping: order.shipping,
          total: order.total,
          currency: order.currency,
          customer_snapshot: order.customerSnapshot,
          shipping_snapshot: order.shippingSnapshot,
          payment_provider: order.paymentProvider,
          payment_intent_id: order.paymentIntentId,
          access_token: order.accessToken,
          locale: order.locale,
          created_at: order.createdAt,
          updated_at: order.updatedAt,
        })
        .select()
        .single();
      unwrap<Row>(res);

      if (order.items.length) {
        const items = order.items.map((item) => ({
          id: item.id,
          order_id: order.id,
          variant_id: item.variantId,
          product_id: item.productId,
          ...fromLoc("product_name", item.productName),
          ...fromLoc("size_label", item.sizeLabel),
          ...fromLoc("color_name", item.colorName),
          sku: item.sku,
          image: item.image,
          unit_price: item.unitPrice,
          quantity: item.quantity,
          line_total: item.lineTotal,
        }));
        unwrap(await db.from("order_items").insert(items).select("id"));
      }

      return order;
    },

    async findOrderByReference(reference) {
      const res = await db
        .from("orders")
        .select("*, order_items(*)")
        .eq("reference", reference)
        .maybeSingle();
      const row = unwrap<Row | null>(res);
      return row ? toOrder(row) : null;
    },

    async findOrderById(id) {
      const res = await db
        .from("orders")
        .select("*, order_items(*)")
        .eq("id", id)
        .maybeSingle();
      const row = unwrap<Row | null>(res);
      return row ? toOrder(row) : null;
    },

    async listOrdersByCustomer(customerId) {
      const res = await db
        .from("orders")
        .select("*, order_items(*)")
        .eq("customer_id", customerId)
        .order("created_at", { ascending: false });
      return unwrap<Row[]>(res).map(toOrder);
    },

    async updateOrder(id, patch) {
      const row: Row = { updated_at: new Date().toISOString() };
      if (patch.status !== undefined) row.status = patch.status;
      if (patch.paymentStatus !== undefined) row.payment_status = patch.paymentStatus;
      if (patch.paymentIntentId !== undefined) row.payment_intent_id = patch.paymentIntentId;
      if (patch.customerId !== undefined) row.customer_id = patch.customerId;

      const res = await db
        .from("orders")
        .update(row)
        .eq("id", id)
        .select("*, order_items(*)")
        .maybeSingle();
      const updated = unwrap<Row | null>(res);
      return updated ? toOrder(updated) : null;
    },

    async findOrderByIdempotencyKey(key) {
      const res = await db
        .from("order_idempotency")
        .select("order_id")
        .eq("key", key)
        .maybeSingle();
      const row = unwrap<Row | null>(res);
      if (!row) return null;
      return this.findOrderById(row.order_id as string);
    },

    async recordIdempotencyKey(key, orderId) {
      // Unique on `key`; a concurrent duplicate loses the race harmlessly.
      await db.from("order_idempotency").insert({ key, order_id: orderId });
    },

    /* --- Stock ----------------------------------------------------------- */
    async reserveStock(lines) {
      // Delegated to a SQL function so the check and the decrement share one
      // transaction — doing it in two round-trips here would race.
      const res = await db.rpc("reserve_stock", {
        lines: lines.map((l) => ({ variant_id: l.variantId, quantity: l.quantity })),
      });
      if (res.error) throw new Error(`supabase: ${res.error.message}`);
      catalogCache = null;
      return res.data === true;
    },

    async releaseStock(lines) {
      const res = await db.rpc("release_stock", {
        lines: lines.map((l) => ({ variant_id: l.variantId, quantity: l.quantity })),
      });
      if (res.error) throw new Error(`supabase: ${res.error.message}`);
      catalogCache = null;
    },

    /* --- Quotes ---------------------------------------------------------- */
    async createQuote(quote) {
      const res = await db
        .from("quote_requests")
        .insert({
          id: quote.id,
          reference: quote.reference,
          product_id: quote.productId,
          category_id: quote.categoryId,
          width: quote.width,
          height: quote.height,
          depth: quote.depth,
          unit: quote.unit,
          color_id: quote.colorId,
          custom_color: quote.customColor,
          material_id: quote.materialId,
          finish: quote.finish,
          quantity: quote.quantity,
          message: quote.message,
          attachments: quote.attachments,
          customer_name: quote.customerName,
          customer_email: quote.customerEmail,
          customer_phone: quote.customerPhone,
          company: quote.company,
          city: quote.city,
          status: quote.status,
          locale: quote.locale,
          created_at: quote.createdAt,
          updated_at: quote.updatedAt,
        })
        .select()
        .single();
      return toQuote(unwrap<Row>(res));
    },

    async findQuoteByReference(reference) {
      const res = await db
        .from("quote_requests")
        .select("*")
        .eq("reference", reference)
        .maybeSingle();
      const row = unwrap<Row | null>(res);
      return row ? toQuote(row) : null;
    },

    /* --- Server-side cart ------------------------------------------------ */
    async getStoredCart(customerId) {
      const res = await db
        .from("carts")
        .select("lines")
        .eq("customer_id", customerId)
        .maybeSingle();
      const row = unwrap<Row | null>(res);
      return (row?.lines as { variantId: string; quantity: number }[]) ?? [];
    },

    async saveStoredCart(customerId, lines) {
      if (!lines.length) {
        unwrap(await db.from("carts").delete().eq("customer_id", customerId).select("customer_id"));
        return;
      }
      unwrap(
        await db
          .from("carts")
          .upsert(
            { customer_id: customerId, lines, updated_at: new Date().toISOString() },
            { onConflict: "customer_id" },
          )
          .select("customer_id"),
      );
    },
  };
}
