import { cookies } from "next/headers";
import { cache } from "react";
import type { Customer, PublicCustomer } from "@/lib/types";
import { getDataSource } from "@/server/db";
import { sign, unsign } from "@/server/signing";

const SESSION_COOKIE = "dari_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

interface SessionPayload {
  sub: string;
  /** Unix seconds. Checked on read — a signed cookie is not a valid one forever. */
  exp: number;
}

export async function createSession(customerId: string): Promise<void> {
  const token = sign<SessionPayload>({
    sub: customerId,
    exp: Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS,
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/** The signed-in customer id, or null. Does not hit the database. */
export async function getSessionCustomerId(): Promise<string | null> {
  const store = await cookies();
  const payload = unsign<SessionPayload>(store.get(SESSION_COOKIE)?.value);
  if (!payload) return null;
  if (payload.exp * 1000 < Date.now()) return null;
  return payload.sub;
}

/** Full customer record, deduped per request. Never exposes the password hash. */
export const getCurrentCustomer = cache(
  async (): Promise<PublicCustomer | null> => {
    const id = await getSessionCustomerId();
    if (!id) return null;

    const customer = await getDataSource().findCustomerById(id);
    if (!customer) return null;

    return toPublic(customer);
  },
);

export function toPublic(customer: Customer): PublicCustomer {
  const { passwordHash: _passwordHash, ...rest } = customer;
  return rest;
}
