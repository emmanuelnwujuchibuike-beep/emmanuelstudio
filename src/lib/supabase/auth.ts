import "server-only";

import { createSupabaseServerClient } from "./server";

export interface SessionClaims {
  userId: string;
  email: string | null;
  role: string | null;
}

/**
 * Returns the verified claims of the current visitor, or `null` when signed
 * out or Supabase is not configured.
 *
 * Uses `getClaims()`, which verifies the JWT signature, rather than
 * `getSession()`, which trusts the cookie as-is. Roles (admin / client) are
 * modelled in a later stage; `role` here is the raw Postgres role claim.
 *
 * Reads cookies → render callers inside <Suspense>.
 */
export async function getSessionClaims(): Promise<SessionClaims | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) return null;

  const { sub, email, role } = data.claims;
  return {
    userId: sub,
    email: typeof email === "string" ? email : null,
    role: typeof role === "string" ? role : null,
  };
}
