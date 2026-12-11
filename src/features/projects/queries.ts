import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { storagePublicUrl } from "@/lib/supabase/storage";
import { createSupabasePublicServerClient, createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database";
import { codeProjects } from "./data";
import { MOTION, motionCategories } from "./categories";
import type { Project } from "./types";

/** Cache tag expired (with updateTag) whenever a video changes in the admin. */
export const PORTFOLIO_CACHE_TAG = "portfolio";

/** A video uploaded in the admin, as a portfolio project. */
function videoToProject(row: Tables<"portfolio_videos">): Project {
  const poster = { src: storagePublicUrl("portfolioMedia", row.poster_path), alt: "" };
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    category: MOTION,
    motionCategories: [row.category],
    kind: motionCategories.find((c) => c.id === row.category)?.label ?? "Motion graphics",
    classification: row.classification,
    status: row.published ? "published" : "draft",
    visibility: "public",
    year: row.year,
    tools: [],
    featuredOrder: row.featured ? 2 : null,
    homepageOrder: null,
    cover: { type: "image", image: poster },
    videos: [
      {
        id: "film",
        label: "Film",
        sources: [{ src: storagePublicUrl("portfolioMedia", row.video_path), type: row.video_type }],
        poster,
        preview: null,
        width: row.width,
        height: row.height,
        seconds: row.duration_seconds === null ? null : Math.round(row.duration_seconds),
        description: null,
      },
    ],
    story: null,
  };
}

/** Published uploads, newest first. Never throws: no database, no uploads. */
async function getUploadedProjects(): Promise<Project[]> {
  "use cache";
  cacheTag(PORTFOLIO_CACHE_TAG);
  cacheLife("days");

  const supabase = createSupabasePublicServerClient();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from("portfolio_videos")
      .select("*")
      .eq("published", true)
      .order("created_at", { ascending: false });
    if (!error) return data.map(videoToProject);
    // PGRST205: the table isn't there yet (migration not applied).
    if (error.code !== "PGRST205") console.error("[portfolio] Could not load videos:", error.message);
  } catch (error) {
    console.error("[portfolio] Video lookup failed:", error);
  }
  cacheLife("minutes");
  return [];
}

/** Every public project: featured first, then in the order they are kept. */
export async function getProjects(): Promise<Project[]> {
  const uploaded = await getUploadedProjects();
  const taken = new Set(codeProjects.map((p) => p.slug));
  return [...codeProjects, ...uploaded.filter((p) => !taken.has(p.slug))]
    .filter((p) => p.status === "published" && p.visibility === "public")
    .sort((a, b) => (a.featuredOrder ?? 999) - (b.featuredOrder ?? 999));
}

export async function getProject(slug: string): Promise<Project | null> {
  return (await getProjects()).find((p) => p.slug === slug) ?? null;
}

/** Other projects, those from the same category first. */
export async function getRelatedProjects(project: Project, limit = 2): Promise<Project[]> {
  const others = (await getProjects()).filter((p) => p.id !== project.id);
  return [...others.filter((p) => p.category === project.category), ...others.filter((p) => p.category !== project.category)].slice(0, limit);
}

/** Projects shown on the homepage. */
export async function getFeaturedProjects(): Promise<Project[]> {
  return (await getProjects())
    .filter((p) => p.homepageOrder !== null)
    .sort((a, b) => a.homepageOrder! - b.homepageOrder!);
}

/**
 * Every uploaded video, drafts included, for the admin. Uses the signed-in
 * session; callers must already have verified the admin.
 */
export async function getVideosForAdmin(): Promise<{ videos: Tables<"portfolio_videos">[]; error: string | null }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { videos: [], error: "Supabase is not configured." };
  const { data, error } = await supabase.from("portfolio_videos").select("*").order("created_at", { ascending: false });
  if (!error) return { videos: data, error: null };
  console.error("[portfolio] admin list failed:", error.code, error.message);
  return {
    videos: [],
    error:
      error.code === "PGRST205"
        ? "The videos table was not found. Apply the database migrations (npm run db:push), then reload."
        : "The videos could not be loaded. Please try again.",
  };
}
