import type {
  Address,
  Category,
  Color,
  Customer,
  Material,
  Order,
  Product,
  ProductImage,
  ProductVariant,
  QuoteRequest,
  Size,
} from "@/lib/types";

/**
 * The read-only catalogue, fetched as one snapshot.
 *
 * Filtering, sorting and faceting run in `src/server/catalog.ts` against this
 * snapshot rather than in SQL. At this catalogue size (tens of products, a few
 * hundred variants) one cached read beats a query per filter change, and it
 * keeps both drivers behaviourally identical. If the catalogue grows past a few
 * thousand products, push `listProducts` down into the driver and give the
 * Supabase implementation a real indexed query.
 */
export interface CatalogSnapshot {
  categories: Category[];
  materials: Material[];
  colors: Color[];
  sizes: Size[];
  products: Product[];
  images: ProductImage[];
  variants: ProductVariant[];
  /** Product id → material ids (the join table). */
  productMaterials: Record<string, string[]>;
}

export interface DataSource {
  readonly name: string;

  /* --- Catalogue (read-only) --------------------------------------------- */
  getCatalog(): Promise<CatalogSnapshot>;

  /* --- Customers --------------------------------------------------------- */
  findCustomerByEmail(email: string): Promise<Customer | null>;
  findCustomerById(id: string): Promise<Customer | null>;
  createCustomer(customer: Customer): Promise<Customer>;
  updateCustomer(
    id: string,
    patch: Partial<Omit<Customer, "id" | "createdAt">>,
  ): Promise<Customer | null>;

  /* --- Addresses --------------------------------------------------------- */
  listAddresses(customerId: string): Promise<Address[]>;
  createAddress(address: Address): Promise<Address>;
  deleteAddress(customerId: string, addressId: string): Promise<boolean>;
  setDefaultAddress(customerId: string, addressId: string): Promise<boolean>;

  /* --- Orders ------------------------------------------------------------ */
  createOrder(order: Order): Promise<Order>;
  findOrderByReference(reference: string): Promise<Order | null>;
  findOrderById(id: string): Promise<Order | null>;
  listOrdersByCustomer(customerId: string): Promise<Order[]>;
  updateOrder(
    id: string,
    patch: Partial<Pick<Order, "status" | "paymentStatus" | "paymentIntentId" | "customerId">>,
  ): Promise<Order | null>;
  /** Idempotency guard: returns an existing order for this key, if any. */
  findOrderByIdempotencyKey(key: string): Promise<Order | null>;
  recordIdempotencyKey(key: string, orderId: string): Promise<void>;

  /* --- Stock ------------------------------------------------------------- */
  /**
   * Atomically decrements stock for the given variants. Returns false without
   * mutating anything if any line would go negative.
   */
  reserveStock(lines: { variantId: string; quantity: number }[]): Promise<boolean>;
  releaseStock(lines: { variantId: string; quantity: number }[]): Promise<void>;

  /* --- Quotes ------------------------------------------------------------ */
  createQuote(quote: QuoteRequest): Promise<QuoteRequest>;
  findQuoteByReference(reference: string): Promise<QuoteRequest | null>;

  /* --- Server-side cart ---------------------------------------------------
     Signed-in customers get a cart that follows them between devices; guests
     stay in the signed cookie alone. Lines are stored as intent (variant +
     quantity) — never prices, which are recomputed on every read. */
  getStoredCart(customerId: string): Promise<{ variantId: string; quantity: number }[]>;
  saveStoredCart(
    customerId: string,
    lines: { variantId: string; quantity: number }[],
  ): Promise<void>;
}
