export const DEFAULT_CLINIC_SLUG = "indore-family-clinic";

export const CLINIC_SLUG =
  (import.meta.env.VITE_CLINIC_SLUG as string | undefined) ?? DEFAULT_CLINIC_SLUG;

export const STAFF_PIN =
  (import.meta.env.VITE_STAFF_PIN as string | undefined) ?? "1234";

export const DEFAULT_APP_URL = "https://queuedoc.example.com";

export const APP_URL =
  (import.meta.env.VITE_APP_URL as string | undefined) ?? DEFAULT_APP_URL;

export const APP_IS_PLACEHOLDER_URL = APP_URL === DEFAULT_APP_URL;

export const CLINIC_TIMEZONE = "Asia/Kolkata";
