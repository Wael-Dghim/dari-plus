import { z } from "zod";

/**
 * Server-side validation. Every mutation entry point parses its input here
 * before touching the datasource — the client's own checks are a convenience,
 * never the gate.
 */

/* --- Primitives ------------------------------------------------------------ */

const trimmed = (max: number) => z.string().trim().max(max);

export const emailSchema = trimmed(180)
  .min(3)
  .email()
  .transform((v) => v.toLowerCase());

/** Tunisian and international formats; deliberately permissive on separators. */
export const phoneSchema = trimmed(30)
  .min(6)
  .regex(/^[+\d][\d\s().-]{5,}$/, "invalid_phone");

export const localeSchema = z.enum(["fr", "ar"]).default("fr");

/* --- Cart ------------------------------------------------------------------ */

export const cartMutationSchema = z.object({
  variantId: trimmed(80).min(1),
  quantity: z.coerce.number().int().min(0).max(20),
});

/* --- Checkout -------------------------------------------------------------- */

export const checkoutSchema = z.object({
  firstName: trimmed(80).min(1, "required"),
  lastName: trimmed(80).min(1, "required"),
  email: emailSchema,
  phone: phoneSchema,
  company: trimmed(120).optional().or(z.literal("")),

  street: trimmed(200).min(3, "required"),
  city: trimmed(90).min(1, "required"),
  postalCode: trimmed(20).min(3, "required"),
  country: trimmed(90).min(2, "required").default("Tunisie"),
  notes: trimmed(600).optional().or(z.literal("")),

  paymentMethod: z.enum(["offline", "card"]).default("offline"),
  locale: localeSchema,
  /** Client-generated; makes a double submit resolve to the same order. */
  idempotencyKey: trimmed(120).min(8),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

/* --- Quote ----------------------------------------------------------------- */

const attachmentSchema = z.object({
  name: trimmed(200).min(1),
  size: z.number().int().min(0).max(5 * 1024 * 1024),
  type: trimmed(120),
  url: z.string().max(8 * 1024 * 1024),
});

export const quoteSchema = z.object({
  productId: trimmed(80).nullable().optional(),
  categoryId: trimmed(80).nullable().optional(),

  width: z.coerce.number().min(0).max(10_000).nullable().optional(),
  height: z.coerce.number().min(0).max(10_000).nullable().optional(),
  depth: z.coerce.number().min(0).max(10_000).nullable().optional(),
  unit: z.enum(["cm", "mm", "m"]).default("cm"),

  colorId: trimmed(80).nullable().optional(),
  customColor: trimmed(400).nullable().optional(),
  materialId: trimmed(80).nullable().optional(),
  finish: trimmed(400).nullable().optional(),

  quantity: z.coerce.number().int().min(1).max(999).default(1),
  message: trimmed(4000).default(""),
  attachments: z.array(attachmentSchema).max(5).default([]),

  customerName: trimmed(160).min(2, "required"),
  customerEmail: emailSchema,
  customerPhone: phoneSchema,
  company: trimmed(160).nullable().optional(),
  city: trimmed(90).nullable().optional(),

  locale: localeSchema,
});

export type QuoteInput = z.infer<typeof quoteSchema>;

/* --- Auth ------------------------------------------------------------------ */

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "required").max(200),
});

export const registerSchema = z.object({
  firstName: trimmed(80).min(1, "required"),
  lastName: trimmed(80).min(1, "required"),
  email: emailSchema,
  phone: phoneSchema.optional().or(z.literal("")),
  password: z.string().min(8, "password_too_short").max(200),
});

export const profileSchema = z.object({
  firstName: trimmed(80).min(1, "required"),
  lastName: trimmed(80).min(1, "required"),
  phone: phoneSchema.optional().or(z.literal("")),
});

export const addressSchema = z.object({
  label: trimmed(60).min(1, "required"),
  street: trimmed(200).min(3, "required"),
  city: trimmed(90).min(1, "required"),
  postalCode: trimmed(20).min(3, "required"),
  country: trimmed(90).min(2).default("Tunisie"),
  isDefault: z.coerce.boolean().default(false),
});

export const resetRequestSchema = z.object({ email: emailSchema });

/* --- Helpers --------------------------------------------------------------- */

/** Flattens a ZodError into `{ field: messageKey }` for form rendering. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}
