import { formatMoney } from "../products/pricing";
import type { Budget, BillingFrequency, DurationUnit, HireEngagementTypeId, HirePackage, HoursPer, PackageAvailability, WorkType } from "./types";

/*
 * How a Hire Me package reads. Pure functions (no server or browser APIs), so
 * the public page, the admin preview and scripts/test-hire.mjs agree.
 * Rules: a figure always carries its currency code and billing frequency;
 * nothing is converted; no figure is shown when none is set.
 */

export const workTypes: Record<WorkType, { label: string; text: string }> = {
  "new-product": { label: "New startup development", text: "Building a first version from an idea, with a developer for the period it takes." },
  "platform-upgrade": { label: "Existing platform upgrades", text: "Making a working website or SaaS faster, safer and easier to change." },
  maintenance: { label: "Maintenance", text: "Keeping a live product updated, secure and working." },
  "ongoing-development": { label: "Ongoing development", text: "New features every week or month, alongside your team or on your behalf." },
  "technical-support": { label: "Technical support", text: "Expert advice, reviews and decisions, booked by the hour." },
  custom: { label: "Custom professional engagement", text: "A role, mix or period that doesn’t fit the others, shaped with you." },
};
export const workTypeOrder = Object.keys(workTypes) as WorkType[];

export const engagementTypeOrder: HireEngagementTypeId[] = ["hourly", "weekly", "monthly", "fixed-duration", "custom"];

const per: Record<BillingFrequency, string> = {
  hour: "per hour",
  day: "per day",
  week: "per week",
  month: "per month",
  engagement: "for the engagement",
};
export const billingLabels: Record<BillingFrequency, string> = {
  hour: "Per hour",
  day: "Per day",
  week: "Per week",
  month: "Per month",
  engagement: "For the whole engagement",
};

export const availabilityLabels: Record<PackageAvailability, string> = {
  open: "Taking requests",
  limited: "Limited availability",
  closed: "Not taking requests now",
};

export interface BudgetText {
  /** "$2,000 – $4,000", "From $50", "$3,000" or "Budget agreed together". */
  main: string;
  /** "USD · per month"; null when no figure is shown. */
  detail: string | null;
  hasFigure: boolean;
}

/** What a visitor reads for a package's budget. Never invents a figure. */
export function budgetText(budget: Budget, locale = "en-GB"): BudgetText {
  const { mode, min, max, currency, billing } = budget;
  if (mode === "quote" || min === null || !currency) return { main: "Budget agreed together", detail: null, hasFigure: false };
  const money = (n: number) => formatMoney(n, currency, locale);
  const detail = `${currency} · ${per[billing]}`;
  if (mode === "range" && max !== null && max > min) return { main: `${money(min)} – ${money(max)}`, detail, hasFigure: true };
  if (mode === "from") return { main: `From ${money(min)}`, detail, hasFigure: true };
  return { main: money(min), detail, hasFigure: true };
}

const unitWords: Record<DurationUnit, [string, string]> = {
  hour: ["hour", "hours"],
  day: ["day", "days"],
  week: ["week", "weeks"],
  month: ["month", "months"],
};
const count = (n: number, unit: DurationUnit) => `${n} ${unitWords[unit][n === 1 ? 0 : 1]}`;

/** "1 to 6 months", "At least 2 weeks", "Up to 20 hours" or null. */
export function durationText(d: HirePackage["duration"]): string | null {
  const { min, max, unit } = d;
  if (min !== null && max !== null) return min === max ? count(min, unit) : `${min} to ${count(max, unit)}`;
  if (min !== null) return `At least ${count(min, unit)}`;
  if (max !== null) return `Up to ${count(max, unit)}`;
  return null;
}

const hoursPer: Record<HoursPer, string> = { day: "a day", week: "a week", month: "a month", engagement: "in total" };

/** "20 hours a week" or null. */
export function hoursText(h: HirePackage["includedHours"]): string | null {
  if (!h) return null;
  const n = Number.isInteger(h.hours) ? String(h.hours) : h.hours.toFixed(1);
  return `${n} ${h.hours === 1 ? "hour" : "hours"} ${hoursPer[h.per]}`;
}

/** Whether a visitor can send a request for it now. */
export const isRequestable = (pkg: Pick<HirePackage, "availability">) => pkg.availability !== "closed";
