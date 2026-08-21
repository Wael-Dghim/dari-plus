/**
 * File-backed datasource — the default when no Supabase credentials are set.
 *
 * The catalogue is served from src/server/data/seed.ts. Everything the site
 * writes (customers, addresses, orders, quotes, stock movements) lives in
 * `.data/store.json` so a dev server restart doesn't lose the orders you just
 * placed. Writes are serialised through a promise chain; if the filesystem is
 * read-only — a serverless target, for instance — the store degrades to
 * in-memory rather than throwing.
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type {
  Address,
  Customer,
  Order,
  ProductVariant,
  QuoteRequest,
} from "@/lib/types";
import {
  categories,
  colors,
  demoCustomer,
  materials,
  productImages,
  products,
  productVariants,
  sizes,
} from "@/server/data/seed";
import { hashPassword } from "@/server/auth/password";
import type { CatalogSnapshot, DataSource } from "./types";

const STORE_PATH = join(process.cwd(), ".data", "store.json");

interface StoreShape {
  customers: Customer[];
  addresses: Address[];
  orders: Order[];
  quotes: QuoteRequest[];
  /** Variant id → stock, overriding the seed value once orders are placed. */
  stock: Record<string, number>;
  /** Idempotency key → order id. */
  idempotency: Record<string, string>;
  /** Customer id → cart lines, for carts that follow a signed-in customer. */
  carts: Record<string, { variantId: string; quantity: number }[]>;
}

function emptyStore(): StoreShape {
  return {
    customers: [],
    addresses: [],
    orders: [],
    quotes: [],
    stock: {},
    idempotency: {},
    carts: {},
  };
}

let store: StoreShape | null = null;
let loading: Promise<StoreShape> | null = null;
let writeQueue: Promise<unknown> = Promise.resolve();
let persistenceAvailable = true;

async function load(): Promise<StoreShape> {
  if (store) return store;
  if (loading) return loading;

  loading = (async () => {
    let loaded = emptyStore();
    try {
      const raw = await readFile(STORE_PATH, "utf8");
      loaded = { ...emptyStore(), ...(JSON.parse(raw) as StoreShape) };
    } catch {
      // No store yet — seed the demo account so the account flow is walkable
      // without registering first.
      loaded.customers.push({
        ...demoCustomer,
        passwordHash: await hashPassword("demo1234"),
      });
    }
    store = loaded;
    return loaded;
  })();

  return loading;
}

/** Serialises writes so two concurrent requests can't clobber the file. */
function persist(): void {
  if (!persistenceAvailable) return;
  writeQueue = writeQueue
    .then(async () => {
      if (!store) return;
      await mkdir(dirname(STORE_PATH), { recursive: true });
      await writeFile(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
    })
    .catch(() => {
      // Read-only filesystem: keep serving from memory for this process.
      persistenceAvailable = false;
    });
}

/* ==========================================================================
   Catalogue
   ========================================================================== */

let catalogCache: CatalogSnapshot | null = null;

async function buildCatalog(): Promise<CatalogSnapshot> {
  const state = await load();

  // Stock overrides accumulated from real orders take precedence over the seed.
  const variants: ProductVariant[] = productVariants.map((v) => {
    const override = state.stock[v.id];
    if (override === undefined) return v;
    return { ...v, stock: override, available: v.available && override > 0 };
  });

  const productMaterials: Record<string, string[]> = {};
  for (const product of products) {
    productMaterials[product.id] = product.materialIds;
  }

  return {
    categories,
    materials,
    colors,
    sizes,
    products,
    images: productImages,
    variants,
    productMaterials,
  };
}

/* ==========================================================================
   Driver
   ========================================================================== */

export function createLocalDataSource(): DataSource {
  return {
    name: "local-file",

    async getCatalog() {
      // Cached, but invalidated by every stock mutation below.
      if (!catalogCache) catalogCache = await buildCatalog();
      return catalogCache;
    },

    /* --- Customers ------------------------------------------------------- */
    async findCustomerByEmail(email) {
      const state = await load();
      const needle = email.trim().toLowerCase();
      return state.customers.find((c) => c.email.toLowerCase() === needle) ?? null;
    },

    async findCustomerById(id) {
      const state = await load();
      return state.customers.find((c) => c.id === id) ?? null;
    },

    async createCustomer(customer) {
      const state = await load();
      state.customers.push(customer);
      persist();
      return customer;
    },

    async updateCustomer(id, patch) {
      const state = await load();
      const index = state.customers.findIndex((c) => c.id === id);
      if (index === -1) return null;
      const updated = {
        ...state.customers[index],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      state.customers[index] = updated;
      persist();
      return updated;
    },

    /* --- Addresses ------------------------------------------------------- */
    async listAddresses(customerId) {
      const state = await load();
      return state.addresses
        .filter((a) => a.customerId === customerId)
        .sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
    },

    async createAddress(address) {
      const state = await load();
      if (address.isDefault) {
        for (const a of state.addresses) {
          if (a.customerId === address.customerId) a.isDefault = false;
        }
      }
      state.addresses.push(address);
      persist();
      return address;
    },

    async deleteAddress(customerId, addressId) {
      const state = await load();
      const before = state.addresses.length;
      state.addresses = state.addresses.filter(
        (a) => !(a.id === addressId && a.customerId === customerId),
      );
      persist();
      return state.addresses.length < before;
    },

    async setDefaultAddress(customerId, addressId) {
      const state = await load();
      let found = false;
      for (const a of state.addresses) {
        if (a.customerId !== customerId) continue;
        a.isDefault = a.id === addressId;
        if (a.isDefault) found = true;
      }
      persist();
      return found;
    },

    /* --- Orders ---------------------------------------------------------- */
    async createOrder(order) {
      const state = await load();
      state.orders.push(order);
      persist();
      return order;
    },

    async findOrderByReference(reference) {
      const state = await load();
      return state.orders.find((o) => o.reference === reference) ?? null;
    },

    async findOrderById(id) {
      const state = await load();
      return state.orders.find((o) => o.id === id) ?? null;
    },

    async listOrdersByCustomer(customerId) {
      const state = await load();
      return state.orders
        .filter((o) => o.customerId === customerId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    async updateOrder(id, patch) {
      const state = await load();
      const index = state.orders.findIndex((o) => o.id === id);
      if (index === -1) return null;
      const updated = {
        ...state.orders[index],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      state.orders[index] = updated;
      persist();
      return updated;
    },

    async findOrderByIdempotencyKey(key) {
      const state = await load();
      const orderId = state.idempotency[key];
      if (!orderId) return null;
      return state.orders.find((o) => o.id === orderId) ?? null;
    },

    async recordIdempotencyKey(key, orderId) {
      const state = await load();
      state.idempotency[key] = orderId;
      persist();
    },

    /* --- Stock ----------------------------------------------------------- */
    async reserveStock(lines) {
      const state = await load();
      const catalog = await this.getCatalog();
      const byId = new Map(catalog.variants.map((v) => [v.id, v]));

      // Validate the whole basket before mutating anything — partial reservation
      // would leave the order in a state no one asked for.
      for (const line of lines) {
        const variant = byId.get(line.variantId);
        if (!variant || !variant.available) return false;
        const current = state.stock[line.variantId] ?? variant.stock;
        if (current < line.quantity) return false;
      }

      for (const line of lines) {
        const variant = byId.get(line.variantId)!;
        const current = state.stock[line.variantId] ?? variant.stock;
        state.stock[line.variantId] = current - line.quantity;
      }

      catalogCache = null; // stock changed — force a rebuild
      persist();
      return true;
    },

    async releaseStock(lines) {
      const state = await load();
      const catalog = await this.getCatalog();
      const byId = new Map(catalog.variants.map((v) => [v.id, v]));

      for (const line of lines) {
        const variant = byId.get(line.variantId);
        if (!variant) continue;
        const current = state.stock[line.variantId] ?? variant.stock;
        state.stock[line.variantId] = current + line.quantity;
      }

      catalogCache = null;
      persist();
    },

    /* --- Quotes ---------------------------------------------------------- */
    async createQuote(quote) {
      const state = await load();
      state.quotes.push(quote);
      persist();
      return quote;
    },

    async findQuoteByReference(reference) {
      const state = await load();
      return state.quotes.find((q) => q.reference === reference) ?? null;
    },

    /* --- Server-side cart ------------------------------------------------ */
    async getStoredCart(customerId) {
      const state = await load();
      return state.carts[customerId] ?? [];
    },

    async saveStoredCart(customerId, lines) {
      const state = await load();
      if (lines.length) state.carts[customerId] = lines;
      else delete state.carts[customerId];
      persist();
    },
  };
}
