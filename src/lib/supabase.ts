import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const DEFAULT_SUPABASE_URL = "https://iqafqhkcuukbedkkupai.supabase.co";
const DEFAULT_SUPABASE_KEY = "sb_publishable_doN_XdU1IX09faB3ty58-w__Cv_CesT";

const url =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? DEFAULT_SUPABASE_URL;
const key =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ??
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ??
  DEFAULT_SUPABASE_KEY;

export const isSupabaseConfigured = Boolean(url && key);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, key!)
  : null;

export function sb(): SupabaseClient {
  if (!supabase) throw new Error("Supabase is not configured");
  return supabase;
}
