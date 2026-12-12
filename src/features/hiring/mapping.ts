import type { HireEngagementTypeRow, HirePackageRow } from "@/types/database";
import type { EngagementType, HirePackage } from "./types";

/* Row-to-package mapping, free of server APIs so the admin preview can use it too. */

const num = (v: number | string | null) => (v === null ? null : Number(v));

export const rowToType = (t: HireEngagementTypeRow): EngagementType => ({ id: t.id, label: t.label, description: t.description, enabled: t.enabled });

export function rowToPackageClient(row: HirePackageRow, type: EngagementType | HireEngagementTypeRow): HirePackage {
  const hours = num(row.included_hours);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    workType: row.work_type,
    engagement: { id: type.id, label: type.label, description: type.description, enabled: type.enabled },
    categorySlugs: row.category_slugs,
    budget: { mode: row.price_mode, min: num(row.price_min), max: num(row.price_max), currency: row.currency, billing: row.billing },
    duration: { unit: row.duration_unit, min: row.duration_min, max: row.duration_max },
    includedHours: hours !== null && row.hours_per ? { hours, per: row.hours_per } : null,
    responsibilities: row.responsibilities,
    availability: row.availability,
    terms: row.terms,
    projectSlugs: row.project_slugs,
    serviceSlugs: row.service_slugs,
    featured: row.featured,
  };
}
