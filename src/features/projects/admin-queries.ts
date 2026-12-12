import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { PortfolioProjectRow } from "@/types/database";

/** Read as the signed-in admin (drafts and archived rows are visible to admins only). */
export async function listProjectsForAdmin(): Promise<{ rows: PortfolioProjectRow[]; error: string | null }> {
  const db = await createSupabaseServerClient();
  if (!db) return { rows: [], error: "Supabase is not configured." };
  const { data, error } = await db.from("portfolio_projects").select("*").order("sort_order");
  if (error) {
    return {
      rows: [],
      error:
        error.code === "PGRST205"
          ? "The portfolio table was not found. Apply the database migrations (npm run db:push): until then the site shows the projects kept in code."
          : "The projects could not be loaded.",
    };
  }
  return { rows: data, error: null };
}

export async function getProjectRow(id: string): Promise<PortfolioProjectRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = await createSupabaseServerClient();
  if (!db) return null;
  const { data } = await db.from("portfolio_projects").select("*").eq("id", id).maybeSingle();
  return data ?? null;
}
