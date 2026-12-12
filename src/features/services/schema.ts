import { z } from "zod";
import { engagementOrder, pathwayOrder } from "./pathways";

const line = z.string().trim().min(1).max(200);
const lines = (max: number) => z.array(line).max(max);
const slugRef = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(80);

/**
 * A service as the admin saves it. Mirrors the checks in the migration, so a
 * bad value is reported on the form instead of failing in the database.
 * There is deliberately no price field: prices belong to the catalogue.
 */
export const serviceSchema = z
  .object({
    title: z.string().trim().min(2, "Give the service a title.").max(120),
    verb: z.enum(["Build", "Improve", "Promote", "Advise"], "Choose what the service does."),
    situation: z.string().trim().min(1, "Describe the visitor’s situation in a sentence.").max(200),
    summary: z.string().trim().min(1, "Write a short introduction.").max(400),
    problems: lines(12),
    deliverables: lines(20),
    capabilities: lines(20),
    audiences: lines(12),
    engagements: z.array(z.enum(engagementOrder as [string, ...string[]])).max(6),
    process: z.array(z.object({ title: line, text: z.string().trim().min(1).max(400) })).max(8),
    faqs: z.array(z.object({ question: line, answer: z.string().trim().min(1).max(800) })).max(12),
    project_slugs: z.array(slugRef).max(8),
    product_slugs: z.array(slugRef).max(8),
    pathways: z.array(z.enum(pathwayOrder)).min(1, "Offer at least one way to start.").max(4),
    primary_pathway: z.enum(pathwayOrder),
    featured: z.boolean(),
    published: z.boolean(),
    sort_order: z.number().int().min(0).max(10000),
    seo_title: z.string().trim().max(70).nullable(),
    seo_description: z.string().trim().max(200).nullable(),
  })
  .refine((s) => s.pathways.includes(s.primary_pathway), { path: ["primary_pathway"], message: "The main way to start must be one you offer." });

export const newServiceSchema = z.object({ slug: slugRef.min(2, "Use lowercase letters, numbers and dashes.") });

export type ServiceInput = z.infer<typeof serviceSchema>;

/** "Title | text" lines to pairs, for the process and questions fields. */
export function parsePairs<A extends string, B extends string>(text: string, a: A, b: B): Record<A | B, string>[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const at = l.indexOf("|");
      return { [a]: (at < 0 ? l : l.slice(0, at)).trim(), [b]: (at < 0 ? "" : l.slice(at + 1)).trim() } as Record<A | B, string>;
    });
}
