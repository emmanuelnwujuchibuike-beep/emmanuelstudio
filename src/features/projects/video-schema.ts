import { z } from "zod";
import { MAX_UPLOAD_BYTES } from "@/lib/supabase/storage";
import { motionCategories } from "./categories";

/** Rules for portfolio videos, shared by the admin form and the server. */

export const videoExtensions: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm" };

/** A problem with a chosen file, in words, or null when it is fine. */
export function validateVideoFile(file: { type: string; size: number }): string | null {
  if (!(file.type in videoExtensions)) return "Choose an MP4 or WebM video. Other formats don’t play in every browser.";
  if (file.size <= 0) return "That file is empty.";
  if (file.size > MAX_UPLOAD_BYTES) {
    return `That video is ${Math.ceil(file.size / 1024 / 1024)} MB. The limit is 50 MB, so export a smaller copy.`;
  }
  return null;
}

const details = {
  title: z.string().trim().min(1, "Give the video a title.").max(80, "Keep the title under 80 characters."),
  description: z
    .string()
    .trim()
    .min(1, "Describe the video in a sentence.")
    .max(300, "Keep the description under 300 characters."),
  category: z.enum(motionCategories.map((c) => c.id) as [string, ...string[]], "Choose a category."),
  classification: z.enum(["demonstration", "commissioned", "own-product"], "Say where the video came from."),
  year: z.number("Enter a year.").int().min(2000, "Enter a year after 2000.").max(2100, "Enter a real year.").nullable(),
  featured: z.boolean(),
  published: z.boolean(),
};

export const videoDetailsSchema = z.object(details);
export type VideoDetails = z.infer<typeof videoDetailsSchema>;

export const newVideoSchema = z.object({
  ...details,
  video_path: z.string().regex(/^videos\/[a-z0-9-]+\.(mp4|webm)$/),
  video_type: z.enum(["video/mp4", "video/webm"]),
  poster_path: z.string().regex(/^covers\/[a-z0-9-]+\.jpg$/),
  width: z.number().int().min(1).max(8192),
  height: z.number().int().min(1).max(8192),
  duration_seconds: z.number().positive().nullable(),
});
export type NewVideo = z.infer<typeof newVideoSchema>;
