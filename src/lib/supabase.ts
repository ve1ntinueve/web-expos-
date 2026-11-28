import { createClient, SupabaseClient } from "@supabase/supabase-js";

let _client: SupabaseClient | null = null;

// Lazy singleton so Next.js build-time module loading doesn't throw when
// SUPABASE_URL / SUPABASE_ANON_KEY are absent from the build environment.
export function getSupabase(): SupabaseClient {
  if (_client) return _client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL und SUPABASE_ANON_KEY müssen gesetzt sein.");
  }
  _client = createClient(url, key);
  return _client;
}

export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    return (getSupabase() as never as Record<string | symbol, unknown>)[prop];
  },
});

export type ExposeLink = {
  id: string;
  token: string;
  estate_id: string;
  address_id: string;
  recipient_label: string | null;
  created_at: string;
  revoked: boolean;
};
