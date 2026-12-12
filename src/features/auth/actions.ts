"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getSafeRedirectPath } from "@/lib/security";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { emailSchema } from "@/lib/validation";

const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required").max(200),
  next: z.string().max(500).optional(),
});

export type SignInState = { error: string | null; email: string };

/**
 * Administrator sign-in (email + password via Supabase Auth), used as a form
 * action so it works — over POST — even before JavaScript loads. There is no
 * public sign-up: accounts are created in the Supabase dashboard and granted
 * admin rights explicitly in `admin_users`. Errors are deliberately generic.
 */
export async function signInAdmin(_previous: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "");
  const parsed = signInSchema.safeParse({
    email,
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });
  if (!parsed.success) return { error: "Enter a valid email and password.", email };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Authentication is not configured.", email };

  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) {
    return {
      error: error.status === 429 ? "Too many attempts. Please wait and try again." : "Incorrect email or password.",
      email,
    };
  }

  const { data: isMember } = await supabase.rpc("is_admin_member");
  if (isMember !== true) {
    await supabase.auth.signOut();
    return { error: "This account does not have administrator access.", email };
  }

  // The password is only the first step: the authenticator code comes next.
  const next = getSafeRedirectPath(parsed.data.next, "/admin/brand");
  redirect(`/admin/two-step?next=${encodeURIComponent(next)}`);
}

export type TwoStepSetup =
  | { ok: true; qr: string; secret: string }
  | { ok: false; error: string };

export type TwoStepState = { error: string | null };

/** Signed in with a password, on the admin list, second step not yet passed. */
async function pendingAdmin() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return null;
  const { data: isMember } = await supabase.rpc("is_admin_member");
  if (isMember !== true) return null;
  return supabase;
}

/**
 * Starts setting up the authenticator: creates an unverified TOTP factor and
 * returns its QR code and secret, shown once. Refused when a verified
 * authenticator already exists (replacing one needs the dashboard, or a
 * signed-in session that has passed the second step).
 */
export async function startTwoStepSetup(): Promise<TwoStepSetup> {
  const supabase = await pendingAdmin();
  if (!supabase) return { ok: false, error: "Please sign in again." };

  const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
  if (listError) return { ok: false, error: "Couldn't read your sign-in settings. Please try again." };
  if (factors.totp.length > 0) return { ok: false, error: "An authenticator is already set up. Enter its code instead." };

  // A setup that was started and never finished leaves an unverified factor; clear it first.
  for (const factor of factors.all) {
    if (factor.factor_type === "totp" && factor.status === "unverified") {
      await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
  }

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "Authenticator app",
    issuer: "Emmanuel Chris admin",
  });
  if (error || !data) {
    return { ok: false, error: "Two-step sign-in couldn't be started. Check that TOTP is enabled in Supabase Auth." };
  }

  const svg = data.totp.qr_code;
  const qr = svg.startsWith("data:") ? svg : `data:image/svg+xml;utf-8,${encodeURIComponent(svg)}`;
  return { ok: true, qr, secret: data.totp.secret };
}

const codeSchema = z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code from your authenticator app.");

/**
 * Checks a 6-digit code against the account's authenticator (or the one being
 * set up) and, when it matches, upgrades the session to the second step.
 * The factor is always looked up on the server, never taken from the form.
 */
export async function verifyTwoStep(_previous: TwoStepState, formData: FormData): Promise<TwoStepState> {
  const code = codeSchema.safeParse(String(formData.get("code") ?? "").replace(/\s/g, ""));
  if (!code.success) return { error: code.error.issues[0]?.message ?? "Enter the 6-digit code." };

  const supabase = await pendingAdmin();
  if (!supabase) return { error: "Your sign-in has expired. Please sign in again." };

  const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
  if (listError) return { error: "Couldn't read your sign-in settings. Please try again." };

  const factor =
    factors.totp[0] ??
    factors.all.find((f) => f.factor_type === "totp" && f.status === "unverified");
  if (!factor) return { error: "No authenticator is set up yet. Start the setup first." };

  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: code.data });
  if (error) {
    return {
      error: error.status === 429 ? "Too many attempts. Please wait and try again." : "That code didn't match. Check the time on your phone and try the newest code.",
    };
  }

  redirect(getSafeRedirectPath(String(formData.get("next") ?? ""), "/admin/brand"));
}

export async function signOutAdmin(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase?.auth.signOut();
  redirect("/admin/sign-in");
}
