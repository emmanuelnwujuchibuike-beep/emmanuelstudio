"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { supabasePublicConfig } from "./env";

let browserClient: SupabaseClient<Database> | null = null;

/**
 * Browser Supabase client (singleton). Uses only the publishable key, so all
 * access is governed by Row Level Security.
 *
 * Returns `null` when Supabase is not configured — callers must handle that
 * (render a disabled state) rather than assume a client exists.
 */
export function getSupabaseBrowserClient(): SupabaseClient<Database> | null {
  if (!supabasePublicConfig) return null;
  browserClient ??= createBrowserClient<Database>(
    supabasePublicConfig.url,
    supabasePublicConfig.publishableKey,
  );
  return browserClient;
}
