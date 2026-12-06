import { connection } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/** Liveness check for uptime monitors and deployment verification. */
export async function GET() {
  // Opt out of prerendering: report the live runtime, not the build.
  await connection();
  return Response.json(
    { status: "ok", supabaseConfigured: isSupabaseConfigured },
    { headers: { "Cache-Control": "no-store" } },
  );
}
