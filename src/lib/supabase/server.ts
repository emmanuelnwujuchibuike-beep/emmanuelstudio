import "server-only";

import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";
import { publicContent } from "@/lib/public-content";
import { supabasePublicConfig } from "./env";

/**
 * Per-request server Supabase client, bound to the visitor's auth cookies.
 * Use in Server Components, Server Actions and Route Handlers.
 *
 * Cache Components note: this reads `cookies()`, which is request-time data.
 * Any component that calls it must render inside a <Suspense> boundary and
 * must not be inside a plain `"use cache"` scope.
 *
 * Returns `null` when Supabase is not configured.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient<Database> | null> {
  if (!supabasePublicConfig) return null;

  const cookieStore = await cookies();

  return createServerClient<Database>(
    supabasePublicConfig.url,
    supabasePublicConfig.publishableKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Called from a Server Component, where cookies are read-only.
            // Safe to ignore: the proxy refreshes the session on each request.
          }
        },
      },
    },
  );
}

/**
 * Bypasses Next's persistent fetch cache. Caching of Supabase reads is owned
 * entirely by the calling `"use cache"` function (cacheTag + cacheLife), which
 * `updateTag` invalidates on publish. Without this, the raw HTTP response was
 * also stored in `.next/cache/fetch-cache`, which survives rebuilds and
 * deploys — so a new build could keep serving data from before a change.
 */
const uncachedFetch: typeof fetch = (input, init) => fetch(input, { ...init, cache: "no-store" });

/** The same read, with anything that leads to a removed product taken out (lib/public-content.ts). */
const publicFetch: typeof fetch = async (input, init) => {
  const response = await uncachedFetch(input, init);
  if (!response.ok || !/json/.test(response.headers.get("content-type") ?? "")) return response;
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("content-encoding");
  return new Response(JSON.stringify(publicContent(await response.json())), { status: response.status, headers });
};

/**
 * Cookie-less server client for public, cacheable reads (e.g. published
 * projects). Safe inside `"use cache"` because it never touches the request.
 */
export function createSupabasePublicServerClient(): SupabaseClient<Database> | null {
  if (!supabasePublicConfig) return null;
  return createServerClient<Database>(
    supabasePublicConfig.url,
    supabasePublicConfig.publishableKey,
    { cookies: { getAll: () => [] }, global: { fetch: publicFetch } },
  );
}
