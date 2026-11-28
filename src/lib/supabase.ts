import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL ?? "";
const key = process.env.SUPABASE_ANON_KEY ?? "";

// Server-seitiger Client. Wird nur in API-Routes / Server Components verwendet,
// der Key geht nie an den Browser.
export const supabase = createClient(url, key);

export type ExposeLink = {
  id: string;
  token: string;
  estate_id: string;
  address_id: string;
  recipient_label: string | null;
  created_at: string;
  revoked: boolean;
};
