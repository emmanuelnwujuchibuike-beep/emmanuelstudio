/**
 * Public Supabase configuration.
 *
 * `process.env.NEXT_PUBLIC_*` must be referenced literally so Next.js can
 * inline the values into the browser bundle. Safe to import anywhere.
 *
 * Key conventions: Supabase's newer publishable key (`sb_publishable_…`) is
 * preferred; the legacy `anon` JWT key is accepted as a fallback.
 */
export interface SupabasePublicConfig {
  url: string;
  publishableKey: string;
}

function readPublicConfig(): SupabasePublicConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )?.trim();

  if (!url || !publishableKey) return null;

  try {
    new URL(url);
  } catch {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[supabase] NEXT_PUBLIC_SUPABASE_URL is not a valid URL.");
    }
    return null;
  }

  return { url, publishableKey };
}

export const supabasePublicConfig = readPublicConfig();

/**
 * True when Supabase credentials are present. When false the app runs in
 * "offline foundation" mode: data features render empty/disabled states
 * instead of throwing.
 */
export const isSupabaseConfigured = supabasePublicConfig !== null;
