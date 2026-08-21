"use server";

import { revalidatePath } from "next/cache";
import type { Address } from "@/lib/types";
import { uid } from "@/lib/utils";
import { getDataSource } from "@/server/db";
import { getSessionCustomerId } from "@/server/auth/session";
import { addressSchema, fieldErrors } from "@/server/validation";

export type AddressResult =
  | { ok: true; addresses: Address[] }
  | { ok: false; errors: Record<string, string> };

/**
 * Address book mutations.
 *
 * Every call re-reads the session and scopes the datasource query by customer
 * id: an address id from another account simply doesn't match, so there is no
 * path from a guessed id to someone else's data.
 */
export async function addAddressAction(raw: unknown): Promise<AddressResult> {
  const customerId = await getSessionCustomerId();
  if (!customerId) return { ok: false, errors: { _form: "unauthorized" } };

  const parsed = addressSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };

  const db = getDataSource();
  const existing = await db.listAddresses(customerId);

  await db.createAddress({
    id: uid("adr"),
    customerId,
    label: parsed.data.label,
    street: parsed.data.street,
    city: parsed.data.city,
    postalCode: parsed.data.postalCode,
    country: parsed.data.country,
    // The first address saved is the default whether or not it was ticked.
    isDefault: parsed.data.isDefault || existing.length === 0,
    createdAt: new Date().toISOString(),
  });

  revalidatePath("/", "layout");
  return { ok: true, addresses: await db.listAddresses(customerId) };
}

export async function deleteAddressAction(addressId: string): Promise<AddressResult> {
  const customerId = await getSessionCustomerId();
  if (!customerId) return { ok: false, errors: { _form: "unauthorized" } };

  const db = getDataSource();
  await db.deleteAddress(customerId, addressId);

  revalidatePath("/", "layout");
  return { ok: true, addresses: await db.listAddresses(customerId) };
}

export async function setDefaultAddressAction(
  addressId: string,
): Promise<AddressResult> {
  const customerId = await getSessionCustomerId();
  if (!customerId) return { ok: false, errors: { _form: "unauthorized" } };

  const db = getDataSource();
  await db.setDefaultAddress(customerId, addressId);

  revalidatePath("/", "layout");
  return { ok: true, addresses: await db.listAddresses(customerId) };
}

export async function listAddressesAction(): Promise<Address[]> {
  const customerId = await getSessionCustomerId();
  if (!customerId) return [];
  return getDataSource().listAddresses(customerId);
}
