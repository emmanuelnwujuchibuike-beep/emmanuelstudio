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

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) {
    await supabase.auth.signOut();
    return { error: "This account does not have administrator access.", email };
  }

  redirect(getSafeRedirectPath(parsed.data.next, "/admin/brand"));
}

export async function signOutAdmin(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase?.auth.signOut();
  redirect("/admin/sign-in");
}
