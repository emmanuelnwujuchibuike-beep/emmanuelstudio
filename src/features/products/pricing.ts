import type { Availability, Money, Offering, PackageComponent, Pricing } from "./types";

/**
 * Prices, written out. Pure functions (no server or browser APIs), so the
 * bundle builder in the browser and the server pages agree, and
 * scripts/test-catalogue-pricing.mjs can check them.
 */

export function formatMoney(amount: number, currency: string, locale = "en-GB"): string {
  const whole = Number.isInteger(amount);
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

const MODEL_WORDS: Record<Pricing["model"], { before?: string; after?: string }> = {
  fixed: {},
  starting: { before: "From" },
  subscription: { after: "a month" },
  hourly: { after: "an hour" },
  monthly: { after: "a month" },
  "custom-quote": {},
  "enquiry-only": {},
};

export interface PriceText {
  /** The headline: "From £1,200", "Custom quote", "On enquiry"… */
  main: string;
  /** "a month", "an hour", or the admin's own interval. */
  suffix: string | null;
  /** The genuine original price, when there is a real discount. */
  was: string | null;
  /** Whether a figure is shown at all. */
  hasAmount: boolean;
}

/** What a visitor reads for an offering's price. Never invents a figure. */
export function priceText(pricing: Pricing | null, locale = "en-GB"): PriceText {
  if (!pricing) return { main: "Price on request", suffix: null, was: null, hasAmount: false };
  if (pricing.model === "enquiry-only") return { main: "On enquiry", suffix: null, was: null, hasAmount: false };
  if (pricing.model === "custom-quote" || pricing.amount === null || !pricing.currency) {
    const recurring = pricing.model === "monthly" || pricing.model === "subscription";
    return { main: recurring ? "Monthly plan, quoted" : "Custom quote", suffix: null, was: null, hasAmount: false };
  }
  const words = MODEL_WORDS[pricing.model];
  const figure = formatMoney(pricing.amount, pricing.currency, locale);
  const was =
    pricing.originalAmount !== null && pricing.originalAmount > pricing.amount
      ? formatMoney(pricing.originalAmount, pricing.currency, locale)
      : null;
  return {
    main: words.before ? `${words.before} ${figure}` : figure,
    suffix: pricing.intervalLabel ? `a ${pricing.intervalLabel}` : (words.after ?? null),
    was,
    hasAmount: true,
  };
}

export function moneyText(money: Money, locale = "en-GB"): string {
  return money.amount === null || !money.currency ? "Priced in your quote" : `+ ${formatMoney(money.amount, money.currency, locale)}`;
}

export interface PackageTotal {
  /** Null when any chosen part has no price yet: the total is quoted instead. */
  amount: number | null;
  currency: string | null;
  /** The chosen optional parts that still need a price. */
  unpriced: string[];
}

/**
 * A bundle's total for the parts a visitor has chosen. Included parts are
 * already in the package price, so only chosen optional parts are added,
 * each once. Mixed currencies are never added together.
 */
export function packageTotal(pricing: Pricing | null, components: PackageComponent[], chosen: ReadonlySet<string>): PackageTotal {
  const base = pricing && pricing.amount !== null && pricing.currency && pricing.model !== "custom-quote" && pricing.model !== "enquiry-only" ? pricing : null;
  const picked = components.filter((c) => c.inclusion === "optional" && chosen.has(c.id));
  const unpriced = picked.filter((c) => c.extra.amount === null || !c.extra.currency).map((c) => c.name);
  if (!base || unpriced.length) return { amount: null, currency: base?.currency ?? null, unpriced };
  let amount = base.amount!;
  for (const c of picked) {
    if (c.extra.currency !== base.currency) return { amount: null, currency: base.currency, unpriced: [c.name] };
    amount += c.extra.amount!;
  }
  return { amount: Math.round(amount * 100) / 100, currency: base.currency, unpriced: [] };
}

export const availabilityText: Record<Availability, string> = {
  available: "Available",
  limited: "Limited availability",
  unavailable: "Not available right now",
  enquiry: "By enquiry",
};

/** Whether a visitor can ask about it now. */
export function isOpen(offering: Pick<Offering, "availability" | "expired" | "slotsRemaining">): boolean {
  if (offering.availability === "unavailable") return false;
  if (offering.expired) return false;
  if (offering.slotsRemaining === 0) return false;
  return true;
}
