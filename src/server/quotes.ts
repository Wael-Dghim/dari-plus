import type { QuoteRequest } from "@/lib/types";
import { generateQuoteReference } from "@/lib/format";
import { uid } from "@/lib/utils";
import { getDataSource } from "@/server/db";
import type { QuoteInput } from "@/server/validation";

/**
 * Records a bespoke enquiry.
 *
 * References to catalogue rows (product, category, colour, material) are
 * checked against the live catalogue and dropped if they don't resolve — a
 * quote is a customer-authored document, and a dangling foreign key here would
 * break the back office later.
 */
export async function createQuote(input: QuoteInput): Promise<QuoteRequest> {
  const db = getDataSource();
  const catalog = await db.getCatalog();

  const productId =
    input.productId && catalog.products.some((p) => p.id === input.productId)
      ? input.productId
      : null;

  const categoryId =
    input.categoryId && catalog.categories.some((c) => c.id === input.categoryId)
      ? input.categoryId
      : // Fall back to the product's own category so every quote is filterable.
        (productId
          ? (catalog.products.find((p) => p.id === productId)?.categoryId ?? null)
          : null);

  const colorId =
    input.colorId && catalog.colors.some((c) => c.id === input.colorId)
      ? input.colorId
      : null;

  const materialId =
    input.materialId && catalog.materials.some((m) => m.id === input.materialId)
      ? input.materialId
      : null;

  const now = new Date().toISOString();

  const quote: QuoteRequest = {
    id: uid("qte"),
    reference: generateQuoteReference(),
    productId,
    categoryId,
    width: input.width ?? null,
    height: input.height ?? null,
    depth: input.depth ?? null,
    unit: input.unit,
    colorId,
    customColor: input.customColor?.trim() || null,
    materialId,
    finish: input.finish?.trim() || null,
    quantity: input.quantity,
    message: input.message.trim(),
    attachments: input.attachments,
    customerName: input.customerName,
    customerEmail: input.customerEmail,
    customerPhone: input.customerPhone,
    company: input.company?.trim() || null,
    city: input.city?.trim() || null,
    status: "pending",
    locale: input.locale,
    createdAt: now,
    updatedAt: now,
  };

  return db.createQuote(quote);
}

export async function getQuoteByReference(
  reference: string,
): Promise<QuoteRequest | null> {
  return getDataSource().findQuoteByReference(reference);
}
