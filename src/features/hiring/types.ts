import type { HireEngagementTypeId, HirePackageRow } from "@/types/database";

export type { HireEngagementTypeId };
export type WorkType = HirePackageRow["work_type"];
export type PriceMode = HirePackageRow["price_mode"];
export type BillingFrequency = HirePackageRow["billing"];
export type DurationUnit = HirePackageRow["duration_unit"];
export type HoursPer = NonNullable<HirePackageRow["hours_per"]>;
export type PackageAvailability = HirePackageRow["availability"];

/** One way of engaging Emmanuel (by the hour, week, month…), as the admin words it. */
export interface EngagementType {
  id: HireEngagementTypeId;
  label: string;
  description: string;
  enabled: boolean;
}

/** The budget a package usually needs. Never a contract, never converted. */
export interface Budget {
  mode: PriceMode;
  min: number | null;
  max: number | null;
  currency: string | null;
  billing: BillingFrequency;
}

/** A Hire Me package. Not a product: choosing one starts a request, never a payment. */
export interface HirePackage {
  id: string;
  slug: string;
  title: string;
  summary: string;
  workType: WorkType;
  engagement: EngagementType;
  categorySlugs: string[];
  budget: Budget;
  duration: { unit: DurationUnit; min: number | null; max: number | null };
  includedHours: { hours: number; per: HoursPer } | null;
  responsibilities: string[];
  availability: PackageAvailability;
  terms: string | null;
  projectSlugs: string[];
  serviceSlugs: string[];
  featured: boolean;
}
