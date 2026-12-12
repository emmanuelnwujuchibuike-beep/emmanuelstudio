import { z } from "zod";
import { motionCategories, portfolioCategories } from "./categories";

/*
 * What the portfolio editor may save. The server runs this on every save, so
 * nothing the browser sends reaches the table unchecked. Text only, no HTML.
 * Media are references: "builtin:<key>" (shipped with the site),
 * "storage:<path>" (portfolio-media uploads) or "/media/…" (files in /public).
 */

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`);
const optional = (max: number) =>
  text(max)
    .nullable()
    .optional()
    .transform((v) => (v ? v : null));

export const mediaRef = z
  .string()
  .trim()
  .regex(/^(builtin:[a-z0-9-]{1,60}|storage:[A-Za-z0-9._\-/]{1,300}|\/media\/[A-Za-z0-9._\-/]{1,200})$/, "Choose a file from the media library.");

const image = z.object({ src: mediaRef, alt: text(300) });
const titled = z.object({ title: text(100).min(1, "Add a title."), text: text(1200) });

const videoPath = z.string().trim().regex(/^(storage:[A-Za-z0-9._\-/]{1,300}|\/media\/[A-Za-z0-9._\-/]{1,200})$/, "Use a /media/… file or an uploaded video.");
/** video/mp4 or video/webm, optionally with codecs (the shipped films list AV1 and HEVC variants). */
const videoType = z.string().trim().regex(/^video\/(mp4|webm)(; ?codecs="[A-Za-z0-9., ]{1,60}")?$/, "Use video/mp4 or video/webm.");

const videoSource = z.object({
  src: videoPath,
  type: videoType,
  media: text(80).optional().transform((v) => (v ? v : undefined)),
});

const video = z.object({
  id: z.string().trim().regex(/^[a-z0-9-]{1,40}$/, "Use lowercase letters, numbers and hyphens."),
  label: text(40).min(1),
  sources: z.array(videoSource).min(1, "Add at least one video file.").max(6),
  poster: image,
  preview: videoPath.nullable(),
  previewSources: z.array(z.object({ src: videoPath, type: videoType })).max(4).optional(),
  width: z.number().int().min(16).max(8000),
  height: z.number().int().min(16).max(8000),
  seconds: z.number().int().min(1).max(3600).nullable(),
  fps: z.number().int().min(1).max(240).nullable().optional(),
  description: optional(1200),
});

const slug = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens.")
  .max(80);

export const projectSchema = z
  .object({
    slug,
    title: text(120).min(1, "Add a title."),
    description: text(400).min(1, "Add a short description."),
    kind: text(80).min(1, "Say what kind of project it is."),
    category: z.enum(portfolioCategories.map((c) => c.id) as [string, ...string[]]),
    motion_categories: z.array(z.enum(motionCategories.map((c) => c.id) as [string, ...string[]])).max(9),
    classification: z.enum(["demonstration", "commissioned", "own-product"]),
    year: z.number().int().min(1990).max(2100).nullable(),
    tools: z.array(text(60).min(1)).max(30),
    featured_order: z.number().min(1).max(99).multipleOf(0.1, "Use at most one decimal place.").nullable(),
    homepage_order: z.number().min(1).max(99).multipleOf(0.1, "Use at most one decimal place.").nullable(),
    cover: z.discriminatedUnion("type", [
      z.object({ type: z.literal("image"), image }),
      z.object({ type: z.literal("art"), art: z.enum(["storefront", "dashboard", "mobile"]) }),
    ]),
    videos: z.array(video).max(6),
    story: z
      .object({
        overview: optional(2000),
        purpose: optional(2000),
        contribution: optional(2000),
        direction: optional(2000),
        process: z.array(titled).max(12),
        result: optional(2000),
        gallery: z.array(image).max(40),
      })
      .nullable(),
    film: z
      .object({
        concept: optional(2000),
        script: z.array(text(300).min(1)).max(40),
        techniques: optional(2000),
        typography: optional(2000),
        sound: optional(2000),
      })
      .nullable(),
    features: z.array(titled).max(12),
    screens: z
      .array(
        z.object({
          image: image.extend({ width: z.number().int().min(16).max(8000), height: z.number().int().min(16).max(8000) }),
          device: z.enum(["desktop", "mobile"]),
          caption: optional(200),
        }),
      )
      .max(12),
    preview: z
      .object({
        url: z.string().trim().url().regex(/^https:\/\//, "Use an https:// address."),
        label: text(80).min(1),
        embed: z.boolean(),
      })
      .nullable(),
    related_slugs: z.array(slug).max(6),
    seo: z.object({
      title: optional(70),
      description: optional(200),
      image: mediaRef.nullable().optional().transform((v) => v ?? null),
    }),
  })
  .superRefine((p, ctx) => {
    if (p.category === "motion-graphics" && p.motion_categories.length === 0) {
      ctx.addIssue({ code: "custom", path: ["motion_categories"], message: "A film needs at least one motion graphics category." });
    }
    if (p.related_slugs.includes(p.slug)) {
      ctx.addIssue({ code: "custom", path: ["related_slugs"], message: "A project can’t be related to itself." });
    }
  });

export type ProjectValues = z.input<typeof projectSchema>;

export const newProjectSchema = z.object({
  slug,
  title: text(120).min(1, "Add a title."),
  category: z.enum(portfolioCategories.map((c) => c.id) as [string, ...string[]]),
});
