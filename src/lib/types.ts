/**
 * DARI+ — domain types.
 *
 * These mirror the relational schema in supabase/migrations/0001_init.sql but
 * normalise the `*_fr` / `*_ar` column pairs into a single `Localized` value so
 * the UI never branches on locale to read a field. Datasource drivers own that
 * mapping; nothing above the driver layer sees a `name_fr`.
 *
 * MONEY: every amount is an integer in millimes (1 TND = 1000 millimes).
 * Integers only — no floats touch a price anywhere in the system.
 */

export type Locale = "fr" | "ar";

export type Localized = { fr: string; ar: string };

/* ==========================================================================
   Catalogue
   ========================================================================== */

export interface Category {
  id: string;
  slug: string;
  name: Localized;
  /** Editorial line shown on collection headers. */
  tagline: Localized;
  description: Localized;
  image: string;
  /** Groups categories under the header's primary nav entries. */
  group: "mobilier" | "decoration";
  sortOrder: number;
  active: boolean;
}

export interface Material {
  id: string;
  slug: string;
  name: Localized;
  description: Localized;
  image: string;
  active: boolean;
}

export interface Size {
  id: string;
  widthCm: number;
  heightCm: number;
  /** Depth is meaningful for case goods and seating; null for flat tops. */
  depthCm: number | null;
  label: Localized;
  /** Added to the product's base price. May be negative. Millimes. */
  priceAdjustment: number;
  sortOrder: number;
  active: boolean;
}

export interface Color {
  id: string;
  slug: string;
  name: Localized;
  hex: string;
  /** Material swatch image; falls back to `hex` when absent. */
  image: string | null;
  /** Links a colourway to its material story. */
  materialId: string | null;
  sortOrder: number;
  active: boolean;
}

export interface ProductImage {
  id: string;
  productId: string;
  url: string;
  alt: Localized;
  /** When set, this image is shown while that colourway is selected. */
  colorId: string | null;
  sortOrder: number;
}

/**
 * A concrete, purchasable combination. Not every (size × color) pair exists —
 * absence from this table means the combination is not offered at all, while
 * `available: false` means offered but temporarily out of stock.
 */
export interface ProductVariant {
  id: string;
  productId: string;
  sizeId: string;
  colorId: string;
  sku: string;
  /** Absolute price for this variant in millimes — authoritative at checkout. */
  price: number;
  stock: number;
  available: boolean;
  image: string | null;
}

export interface Product {
  id: string;
  slug: string;
  categoryId: string;
  name: Localized;
  shortDescription: Localized;
  description: Localized;
  /** Editorial paragraph about make and materials. */
  craft: Localized;
  /** Millimes. The lowest variant price is what the catalogue advertises. */
  basePrice: number;
  materialIds: string[];
  featured: boolean;
  active: boolean;
  /** Signals the piece is primarily made to order. */
  madeToOrder: boolean;
  createdAt: string;
  updatedAt: string;
}

/** A product joined with everything needed to render a detail page. */
export interface ProductDetail extends Product {
  category: Category;
  images: ProductImage[];
  sizes: Size[];
  colors: Color[];
  variants: ProductVariant[];
  materials: Material[];
  /** Cheapest available variant price, in millimes. */
  fromPrice: number;
}

/** Catalogue card projection — deliberately lighter than ProductDetail. */
export interface ProductCard {
  id: string;
  slug: string;
  name: Localized;
  shortDescription: Localized;
  category: Pick<Category, "id" | "slug" | "name">;
  image: string;
  hoverImage: string | null;
  fromPrice: number;
  colors: Pick<Color, "id" | "slug" | "name" | "hex" | "image">[];
  sizeLabels: Localized[];
  featured: boolean;
  madeToOrder: boolean;
  inStock: boolean;
  createdAt: string;
}

/* ==========================================================================
   Cart
   ========================================================================== */

/** What the client is allowed to assert. Prices are never included. */
export interface CartLineInput {
  variantId: string;
  quantity: number;
}

/** Server-resolved line: every displayed number here was recomputed. */
export interface CartLine {
  variantId: string;
  quantity: number;
  productId: string;
  slug: string;
  name: Localized;
  categoryName: Localized;
  sizeLabel: Localized;
  colorName: Localized;
  colorHex: string;
  sku: string;
  image: string;
  /** Millimes, per unit. */
  unitPrice: number;
  /** unitPrice × quantity, millimes. */
  lineTotal: number;
  available: boolean;
  /** Cap applied because stock ran short; null when the request was honoured. */
  stockLimited: number | null;
}

export interface CartTotals {
  subtotal: number;
  shipping: number;
  total: number;
  itemCount: number;
  currency: "TND";
  /** Threshold above which shipping is complimentary, millimes. */
  freeShippingThreshold: number;
}

export interface Cart {
  lines: CartLine[];
  totals: CartTotals;
  /** Lines dropped because the variant vanished or was deactivated. */
  removed: string[];
}

/* ==========================================================================
   Orders
   ========================================================================== */

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "in_production"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentStatus =
  | "awaiting_payment"
  | "processing"
  | "paid"
  | "failed"
  | "cancelled"
  | "refunded";

export interface CustomerSnapshot {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company: string | null;
}

export interface ShippingSnapshot {
  street: string;
  city: string;
  postalCode: string;
  country: string;
  notes: string | null;
}

export interface OrderItem {
  id: string;
  orderId: string;
  variantId: string;
  productId: string;
  /** Frozen at purchase time — the catalogue may change afterwards. */
  productName: Localized;
  sizeLabel: Localized;
  colorName: Localized;
  sku: string;
  image: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  reference: string;
  customerId: string | null;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  /** Millimes. */
  subtotal: number;
  shipping: number;
  total: number;
  currency: "TND";
  customerSnapshot: CustomerSnapshot;
  shippingSnapshot: ShippingSnapshot;
  paymentProvider: string;
  paymentIntentId: string | null;
  /** Guest orders are retrieved with this token; never guessable. */
  accessToken: string;
  locale: Locale;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

/* ==========================================================================
   Quotes
   ========================================================================== */

export type QuoteStatus =
  | "pending"
  | "contacted"
  | "quoted"
  | "accepted"
  | "rejected"
  | "closed";

export type DimensionUnit = "cm" | "mm" | "m";

export interface QuoteAttachment {
  name: string;
  size: number;
  type: string;
  /** Data URL for the local datasource; an object-storage key under Supabase. */
  url: string;
}

export interface QuoteRequest {
  id: string;
  reference: string;
  productId: string | null;
  categoryId: string | null;
  width: number | null;
  height: number | null;
  depth: number | null;
  unit: DimensionUnit;
  colorId: string | null;
  customColor: string | null;
  materialId: string | null;
  finish: string | null;
  quantity: number;
  message: string;
  attachments: QuoteAttachment[];
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  company: string | null;
  city: string | null;
  status: QuoteStatus;
  locale: Locale;
  createdAt: string;
  updatedAt: string;
}

/* ==========================================================================
   Customers
   ========================================================================== */

export interface Customer {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  /** scrypt digest, `salt:hash`. Never leaves the server. */
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

/** Customer shape safe to serialise to the client. */
export type PublicCustomer = Omit<Customer, "passwordHash">;

export interface Address {
  id: string;
  customerId: string;
  label: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
  createdAt: string;
}

/* ==========================================================================
   Catalogue querying
   ========================================================================== */

export type SortKey = "relevance" | "newest" | "price_asc" | "price_desc";

export interface CatalogQuery {
  search?: string;
  categories?: string[];
  colors?: string[];
  materials?: string[];
  sizes?: string[];
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  sort?: SortKey;
}

export interface CatalogFacets {
  categories: { id: string; slug: string; name: Localized; count: number }[];
  colors: { id: string; slug: string; name: Localized; hex: string; count: number }[];
  materials: { id: string; slug: string; name: Localized; count: number }[];
  sizes: { id: string; label: Localized; count: number }[];
  priceRange: { min: number; max: number };
}
