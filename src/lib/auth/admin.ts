import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Administrator authorisation — always decided on the server.
 *
 * 1. `auth.getClaims()` verifies the session JWT (never `getSession()`, which
 *    trusts the cookie as-is).
 * 2. `public.is_admin_member()` checks membership in `admin_users`.
 * 3. The session must have passed the second step (an authenticator code,
 *    `aal2`). `public.is_admin()`, which every RLS policy uses, requires the
 *    same, so the UI gate and the database agree.
 *
 * Even if this layer were bypassed, RLS and storage policies reject writes
 * from non-admins. Client-side checks are only ever cosmetic.
 */
export type AdminSession =
  | { status: "unconfigured" }
  | { status: "signed-out" }
  | { status: "forbidden"; email: string | null }
  /** On the admin list, signed in with a password, but the second step is still to do. */
  | { status: "two-step"; email: string | null; enrolled: boolean }
  | { status: "admin"; userId: string; email: string | null };

export const getAdminSession = cache(async (): Promise<AdminSession> => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { status: "unconfigured" };

  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return { status: "signed-out" };

  const email = typeof data.claims.email === "string" ? data.claims.email : null;
  const { data: isMember, error: rpcError } = await supabase.rpc("is_admin_member");
  if (rpcError || isMember !== true) return { status: "forbidden", email };

  // Read from the verified JWT (aal claim) and the user's factors; no extra request.
  const { data: level } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (level?.currentLevel !== "aal2") {
    return { status: "two-step", email, enrolled: level?.nextLevel === "aal2" };
  }

  return { status: "admin", userId: data.claims.sub, email };
});

/**
 * For admin pages/layouts: returns the admin session or redirects to the
 * sign-in page (which explains forbidden / unconfigured states).
 * Reads cookies → call inside a <Suspense> boundary.
 */
export async function requireAdmin(): Promise<Extract<AdminSession, { status: "admin" }>> {
  const session = await getAdminSession();
  if (session.status === "two-step") redirect("/admin/two-step");
  if (session.status !== "admin") redirect("/admin/sign-in");
  return session;
}

/** For Server Actions: never redirects, returns null when not an admin. */
export async function getAdminForAction(): Promise<Extract<AdminSession, { status: "admin" }> | null> {
  const session = await getAdminSession();
  return session.status === "admin" ? session : null;
}
