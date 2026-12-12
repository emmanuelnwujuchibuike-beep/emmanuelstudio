import { z } from "zod";
import { engagementTypeOrder, workTypeOrder } from "./budget";
import type { HireEngagementTypeId, WorkType } from "./types";

const workTypeIds = workTypeOrder as [WorkType, ...WorkType[]];
const engagementIds = engagementTypeOrder as [HireEngagementTypeId, ...HireEngagementTypeId[]];

const line = z.string().trim().min(1).max(200);
const slugRef = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(80);
const amount = z.number().finite().min(0, "Amounts can’t be negative.").max(9_999_999_999.99).nullable();

/**
 * A Hire Me package as the admin saves it. Mirrors the migration's checks so a
 * bad value is reported on the form, not by the database. The currency is the
 * admin's own choice: nothing is converted.
 */
export const hirePackageSchema = z
  .object({
    title: z.string().trim().min(2, "Give the package a title.").max(120),
    summary: z.string().trim().min(1, "Describe who it is for.").max(400),
    work_type: z.enum(workTypeIds, "Choose the kind of work."),
    engagement_type: z.enum(engagementIds, "Choose an arrangement."),
    category_slugs: z.array(slugRef).max(9),
    price_mode: z.enum(["fixed", "range", "from", "quote"]),
    price_min: amount,
    price_max: amount,
    currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "Use a three-letter currency code, e.g. USD.").nullable(),
    billing: z.enum(["hour", "day", "week", "month", "engagement"]),
    duration_unit: z.enum(["hour", "day", "week", "month"]),
    duration_min: z.number().int().min(1).max(1000).nullable(),
    duration_max: z.number().int().min(1).max(1000).nullable(),
    included_hours: z.number().positive().max(2000).nullable(),
    hours_per: z.enum(["day", "week", "month", "engagement"]).nullable(),
    responsibilities: z.array(line).max(15),
    availability: z.enum(["open", "limited", "closed"]),
    terms: z.string().trim().max(1200).nullable(),
    project_slugs: z.array(slugRef).max(6),
    service_slugs: z.array(slugRef).max(6),
    featured: z.boolean(),
    published: z.boolean(),
    sort_order: z.number().int().min(0).max(10000),
  })
  .superRefine((p, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (p.price_mode === "quote") {
      if (p.price_min !== null || p.price_max !== null) issue("price_min", "A custom quote shows no figure: clear the amounts or choose another way to show the budget.");
    } else {
      if (p.price_min === null) issue("price_min", "Enter the amount.");
      if (!p.currency) issue("currency", "Choose the currency for this amount.");
      if (p.price_mode === "range") {
        if (p.price_max === null) issue("price_max", "Enter the top of the range.");
        else if (p.price_min !== null && p.price_max <= p.price_min) issue("price_max", "The top of the range must be higher than the bottom.");
      } else if (p.price_max !== null) {
        issue("price_max", "Only a range has a second amount.");
      }
    }
    if (p.duration_min !== null && p.duration_max !== null && p.duration_max < p.duration_min) issue("duration_max", "The longest period can’t be shorter than the shortest.");
    if ((p.included_hours === null) !== (p.hours_per === null)) issue("included_hours", "Give both the hours and how often they apply, or neither.");
  });

export const newHirePackageSchema = z.object({ slug: slugRef.min(2, "Use lowercase letters, numbers and dashes.") });

export const engagementTypeSchema = z.object({
  id: z.enum(engagementIds),
  label: z.string().trim().min(2, "Name the arrangement.").max(60),
  description: z.string().trim().max(300),
  enabled: z.boolean(),
});

export const commercialSettingsSchema = z.object({
  default_deposit_percent: z.number().int("Use a whole number.").min(0).max(100, "Between 0 and 100."),
  deposit_after_preview: z.boolean(),
});

export type HirePackageInput = z.infer<typeof hirePackageSchema>;
