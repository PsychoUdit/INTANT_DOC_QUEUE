/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  readonly VITE_STAFF_PIN?: string;
  readonly VITE_APP_URL?: string;
  readonly VITE_CLINIC_SLUG?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}