"use server";

import { revalidatePath } from "next/cache";
import type { PublicCustomer } from "@/lib/types";
import { uid } from "@/lib/utils";
import { mergeGuestCartIntoAccount } from "@/server/cart";
import { getDataSource } from "@/server/db";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import {
  createSession,
  destroySession,
  getSessionCustomerId,
  toPublic,
} from "@/server/auth/session";
import {
  fieldErrors,
  loginSchema,
  profileSchema,
  registerSchema,
  resetRequestSchema,
} from "@/server/validation";

export type AuthResult =
  | { ok: true; customer: PublicCustomer }
  | { ok: false; errors: Record<string, string> };

export async function loginAction(raw: unknown): Promise<AuthResult> {
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };

  const db = getDataSource();
  const customer = await db.findCustomerByEmail(parsed.data.email);

  // Same response whether the account is missing or the password is wrong —
  // otherwise this endpoint enumerates registered addresses.
  if (!customer) {
    // Spend comparable time so timing doesn't leak existence either.
    await hashPassword(parsed.data.password);
    return { ok: false, errors: { _form: "bad_credentials" } };
  }

  const valid = await verifyPassword(parsed.data.password, customer.passwordHash);
  if (!valid) return { ok: false, errors: { _form: "bad_credentials" } };

  await createSession(customer.id);
  await mergeGuestCartIntoAccount(customer.id);
  revalidatePath("/", "layout");

  return { ok: true, customer: toPublic(customer) };
}

export async function registerAction(raw: unknown): Promise<AuthResult> {
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };

  const db = getDataSource();
  const existing = await db.findCustomerByEmail(parsed.data.email);
  if (existing) return { ok: false, errors: { email: "email_taken" } };

  const now = new Date().toISOString();
  const customer = await db.createCustomer({
    id: uid("cus"),
    email: parsed.data.email,
    firstName: parsed.data.firstName,
    lastName: parsed.data.lastName,
    phone: parsed.data.phone || null,
    passwordHash: await hashPassword(parsed.data.password),
    createdAt: now,
    updatedAt: now,
  });

  await createSession(customer.id);
  await mergeGuestCartIntoAccount(customer.id);
  revalidatePath("/", "layout");

  return { ok: true, customer: toPublic(customer) };
}

export async function logoutAction(): Promise<{ ok: true }> {
  await destroySession();
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateProfileAction(raw: unknown): Promise<AuthResult> {
  const customerId = await getSessionCustomerId();
  if (!customerId) return { ok: false, errors: { _form: "unauthorized" } };

  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };

  const updated = await getDataSource().updateCustomer(customerId, {
    firstName: parsed.data.firstName,
    lastName: parsed.data.lastName,
    phone: parsed.data.phone || null,
  });

  if (!updated) return { ok: false, errors: { _form: "unauthorized" } };

  revalidatePath("/", "layout");
  return { ok: true, customer: toPublic(updated) };
}

/**
 * Password reset request.
 *
 * Always reports success: revealing whether an address is registered turns this
 * into an account-enumeration oracle. Wiring an actual mailer is the remaining
 * step — the token issuing belongs here, next to the lookup.
 */
export async function requestPasswordResetAction(
  raw: unknown,
): Promise<{ ok: boolean; errors?: Record<string, string> }> {
  const parsed = resetRequestSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };

  const customer = await getDataSource().findCustomerByEmail(parsed.data.email);
  if (customer) {
    // TODO(mail): issue a single-use, expiring token and send the reset link.
    // Intentionally not implemented rather than faked — a reset flow that
    // appears to work but sends nothing is worse than one that is visibly absent.
  }

  return { ok: true };
}
