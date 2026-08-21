import { createLocalDataSource } from "./local";
import { createSupabaseDataSource } from "./supabase";
import type { DataSource } from "./types";

export type { CatalogSnapshot, DataSource } from "./types";

let instance: DataSource | null = null;

/**
 * Resolves the datasource once per process.
 *
 * Supabase is used when both credentials are present; otherwise the app runs on
 * the file-backed store so `npm run dev` works with no configuration at all.
 *
 * Server-only: the service role key bypasses RLS. Nothing under src/server is
 * imported from a "use client" module, and the key is read from a non-public
 * env var so a client bundle could not resolve it even by mistake.
 */
export function getDataSource(): DataSource {
  if (instance) return instance;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  instance = url && key ? createSupabaseDataSource(url, key) : createLocalDataSource();
  return instance;
}
