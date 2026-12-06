import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { supabasePublicConfig } from "./env";

/**
 * Privileged Supabase client. BYPASSES ROW LEVEL SECURITY.
 *
 * - Server-only: the `server-only` import makes any client-side import a
 *   build error, and the key has no NEXT_PUBLIC_ prefix so it is never inlined.
 * - Use only in trusted server code (admin Server Actions, webhooks) after the
 *   caller's authorisation has been verified.
 *
 * Returns `null` when the secret key is not configured.
 */
export function createSupabaseAdminClient(): SupabaseClient<Database> | null {
  const secretKey =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabasePublicConfig || !secretKey) return null;

  return createClient<Database>(supabasePublicConfig.url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
