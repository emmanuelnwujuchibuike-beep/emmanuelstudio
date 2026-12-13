import { linkHubSchema } from "@/features/link-hub/schema";
import { z } from "zod";
import { homeSectionIds } from "@/features/home/content/types";

/*
 * Validation for everything the admin can store in site_content. Run on the
 * server for every save; the browser's copy only shows messages early.
 * Plain text only: no HTML, no scripts, no arbitrary URLs.
 */

/** Public pages whose title, description, share image and indexing can be edited. */
export const editablePages = [
  { path: "/", name: "Home" },
  { path: "/work", name: "Work" },
  { path: "/products", name: "Products" },
  { path: "/services", name: "Services" },
  { path: "/hire", name: "Hire me" },
  { path: "/collaborate", name: "Collaborate" },
  { path: "/improve", name: "Improve" },
  { path: "/start-a-project", name: "Start a project" },
  { path: "/about", name: "About" },
  { path: "/contact", name: "Contact" },
  { path: "/privacy", name: "Privacy policy" },
  { path: "/terms", name: "Terms of service" },
] as const;

/** Customer pathways that must stay in the header: they can be renamed, not hidden. */
export const lockedNavHrefs = ["/hire", "/collaborate", "/contact"] as const;

/** Site routes a link may point to (and anything below the listed sections). */
const knownRoutes = new Set<string>(["/", ...editablePages.map((p) => p.path), "/track"]);
const sectionPrefixes = ["/work/", "/products/", "/services/"];

export function isAllowedHref(href: string): boolean {
  if (/^https:\/\/[^\s"'<>]+$/i.test(href)) return href.length <= 500;
  if (/^mailto:[^\s"'<>@]+@[^\s"'<>@]+$/i.test(href)) return true;
  const [path] = href.split(/[?#]/);
  if (!path || !/^\/[a-z0-9\-/]*$/.test(path)) return false;
  return knownRoutes.has(path) || sectionPrefixes.some((p) => path.startsWith(p) && /^[a-z0-9-]+$/.test(path.slice(p.length)));
}

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`);
const optionalText = (max: number) => text(max).optional().transform((v) => (v ? v : undefined));
const href = z.string().trim().refine(isAllowedHref, "Use a page on this site (like /work) or an https:// address.");
const cta = z.object({ label: text(40).min(1, "Add a label."), href }).nullable();
const titled = z.object({ title: text(80).min(1), text: text(240) });

const sectionEdit = z.object({
  id: z.enum(homeSectionIds),
  visible: z.boolean().optional(),
  order: z.number().int().min(0).max(999).optional(),
  heading: z.object({ text: text(160), accent: text(120).nullable() }).optional(),
  description: text(600).nullable().optional(),
  cta: cta.optional(),
  secondaryCta: cta.optional(),
});

export const homepageSchema = z.object({
  sections: z.array(sectionEdit).max(homeSectionIds.length).optional(),
  content: z
    .object({
      introduction: z.object({ disciplines: z.array(titled).max(12) }).optional(),
      build: z.object({ types: z.array(titled.extend({ figure: z.enum(["website", "application", "saas", "commerce", "business", "tool", "prototype"]) })).max(12) }).optional(),
      hire: z
        .object({
          engagements: z.array(titled.extend({ cadence: z.enum(["project", "month", "week", "hour", "ongoing", "custom"]) })).max(12),
          emptyState: titled,
        })
        .optional(),
      collaborate: z.object({ hiringIs: text(200), collaboratingIs: text(200), opportunities: z.array(text(80).min(1)).max(16) }).optional(),
      improve: z.object({ fixes: z.array(text(80).min(1)).max(16) }).optional(),
      process: z.object({ steps: z.array(titled).max(10) }).optional(),
      about: z.object({ expertise: z.array(text(60).min(1)).max(12) }).optional(),
      closing: z.object({ paths: z.array(z.object({ prompt: text(80).min(1), text: text(200), cta: z.object({ label: text(40).min(1), href }) })).max(6) }).optional(),
    })
    .optional(),
});

export const navigationSchema = z.object({
  items: z
    .array(
      z.object({
        href,
        label: optionalText(40),
        description: optionalText(90),
        visible: z.boolean().optional(),
        order: z.number().int().min(0).max(99).optional(),
      }),
    )
    .max(20)
    .optional()
    .refine(
      (items) => !items || lockedNavHrefs.every((h) => items.find((i) => i.href === h)?.visible !== false),
      "Hire me, Collaborate and Contact stay in the header: rename them if you like, but they can’t be hidden.",
    ),
  ctaLabel: optionalText(40),
  hireLabel: optionalText(30),
});

export const footerSchema = z.object({
  columns: z
    .array(z.object({ title: text(40).min(1, "Give the column a title."), links: z.array(z.object({ label: text(50).min(1), href })).min(1).max(10) }))
    .max(4)
    .optional(),
});

const mediaRef = z
  .string()
  .trim()
  .regex(/^(builtin:[a-z0-9-]{1,60}|storage:[A-Za-z0-9._\-/]{1,300}|https:\/\/[^\s"'<>]{1,500})$/, "Choose an image from the media library.");

export const pagesSchema = z.object({
  pages: z
    .record(
      z.string().refine((p) => editablePages.some((e) => e.path === p), "Unknown page."),
      z.object({
        title: optionalText(70),
        description: optionalText(200),
        image: mediaRef.optional().or(z.literal("").transform(() => undefined)),
        noindex: z.boolean().optional(),
      }),
    )
    .optional()
    .refine((pages) => !pages?.["/"]?.noindex, "The home page can’t be hidden from search engines."),
});

export const contentSchemas = {
  homepage: homepageSchema,
  navigation: navigationSchema,
  footer: footerSchema,
  pages: pagesSchema,
  "link-hub": linkHubSchema,
} as const;
