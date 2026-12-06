import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabasePublicConfig } from "./env";

/**
 * Refreshes the Supabase auth session on each matched request and writes
 * the updated cookies onto the response. Called from `src/proxy.ts`.
 *
 * Also reports whether the request carries a valid (signature-checked)
 * session, so `src/proxy.ts` can send signed-out visitors to sign-in with a
 * real HTTP redirect. That is only a convenience: authorisation (including
 * the admin role) is still enforced by the layouts, server actions and RLS.
 * When Supabase is not configured this is a no-op and `signedIn` is false.
 */
export async function updateSupabaseSession(
  request: NextRequest,
): Promise<{ response: NextResponse; signedIn: boolean }> {
  let response = NextResponse.next({ request });
  if (!supabasePublicConfig) return { response, signedIn: false };

  const supabase = createServerClient(
    supabasePublicConfig.url,
    supabasePublicConfig.publishableKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
          for (const [key, value] of Object.entries(headers ?? {})) {
            response.headers.set(key, value);
          }
        },
      },
    },
  );

  // Validates the JWT and triggers a token refresh when needed.
  // Do not add logic between client creation and this call.
  const { data } = await supabase.auth.getClaims();

  return { response, signedIn: !!data?.claims?.sub };
}
