// Unit checks for Hire Me (Part 10): how budgets, periods and hours read, and
// the admin validation that guards prices, currencies and durations.
// Pure code only, so this runs without the site or the database:
//   npm run test:hire
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url, { alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) } });
const { budgetText, durationText, hoursText, isRequestable, workTypes, workTypeOrder, engagementTypeOrder } = await jiti.import("../src/features/hiring/budget.ts");
const { hirePackageSchema, engagementTypeSchema, commercialSettingsSchema, newHirePackageSchema } = await jiti.import("../src/features/hiring/schema.ts");

let passed = 0;
const check = (name, fn) => {
  fn();
  passed++;
  console.log(`  ok  ${name}`);
};

const budget = (over = {}) => ({ mode: "fixed", min: 3000, max: null, currency: "USD", billing: "month", ...over });
const valid = {
  title: "Ongoing development",
  summary: "For a team that needs a developer every month.",
  work_type: "ongoing-development",
  engagement_type: "monthly",
  category_slugs: ["web-applications"],
  price_mode: "range",
  price_min: 2000,
  price_max: 4000,
  currency: "usd",
  billing: "month",
  duration_unit: "month",
  duration_min: 1,
  duration_max: 12,
  included_hours: 80,
  hours_per: "month",
  responsibilities: ["New features"],
  availability: "open",
  terms: null,
  project_slugs: [],
  service_slugs: [],
  featured: false,
  published: true,
  sort_order: 10,
};
const errorsOf = (over) => {
  const r = hirePackageSchema.safeParse({ ...valid, ...over });
  return r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [i.path.join("."), i.message]));
};

console.log("Budget wording");
check("a quote shows no figure and no currency", () => assert.deepEqual(budgetText(budget({ mode: "quote", min: null })), { main: "Budget agreed together", detail: null, hasFigure: false }));
check("a missing amount falls back to a quote, never a made-up figure", () => assert.equal(budgetText(budget({ min: null })).hasFigure, false));
check("a missing currency shows no figure (nothing is assumed or converted)", () => assert.equal(budgetText(budget({ currency: null })).hasFigure, false));
check("a fixed price carries its currency code and billing", () => assert.deepEqual(budgetText(budget()), { main: "US$3,000", detail: "USD · per month", hasFigure: true }));
check("a range shows both ends in the same currency", () => assert.equal(budgetText(budget({ mode: "range", min: 2000, max: 4000, currency: "GBP" })).main, "£2,000 – £4,000"));
check("a range with a bad top end shows only the bottom figure", () => assert.equal(budgetText(budget({ mode: "range", min: 2000, max: 1000 })).main, "US$2,000"));
check("'from' reads as a starting figure", () => assert.equal(budgetText(budget({ mode: "from", min: 50, billing: "hour" })).main, "From US$50"));
check("each billing frequency is spelled out", () => {
  for (const [billing, words] of [["hour", "per hour"], ["day", "per day"], ["week", "per week"], ["month", "per month"], ["engagement", "for the engagement"]])
    assert.equal(budgetText(budget({ billing })).detail, `USD · ${words}`);
});
check("other currencies stay as entered (NGN, EUR)", () => {
  assert.match(budgetText(budget({ currency: "NGN", min: 500000 })).detail, /^NGN/);
  assert.match(budgetText(budget({ currency: "EUR", min: 900 })).main, /€900/);
});
check("pennies show only when there are some", () => assert.equal(budgetText(budget({ min: 99.5 })).main, "US$99.50"));

console.log("Periods and hours");
check("a closed range of months", () => assert.equal(durationText({ unit: "month", min: 1, max: 6 }), "1 to 6 months"));
check("an open-ended minimum", () => assert.equal(durationText({ unit: "week", min: 2, max: null }), "At least 2 weeks"));
check("a maximum only", () => assert.equal(durationText({ unit: "hour", min: null, max: 20 }), "Up to 20 hours"));
check("singular units", () => assert.equal(durationText({ unit: "month", min: 1, max: null }), "At least 1 month"));
check("equal ends read as one period", () => assert.equal(durationText({ unit: "day", min: 5, max: 5 }), "5 days"));
check("no limits shows nothing", () => assert.equal(durationText({ unit: "month", min: null, max: null }), null));
check("included hours", () => assert.equal(hoursText({ hours: 20, per: "week" }), "20 hours a week"));
check("half hours and totals", () => assert.equal(hoursText({ hours: 7.5, per: "engagement" }), "7.5 hours in total"));
check("availability: closed packages take no request", () => {
  assert.equal(isRequestable({ availability: "closed" }), false);
  assert.equal(isRequestable({ availability: "limited" }), true);
});
check("all six kinds of work and five arrangements are named", () => {
  assert.equal(workTypeOrder.length, 6);
  assert.deepEqual(engagementTypeOrder, ["hourly", "weekly", "monthly", "fixed-duration", "custom"]);
  assert.ok(workTypeOrder.every((w) => workTypes[w].label && workTypes[w].text));
});

console.log("Admin validation");
check("a complete package passes and the currency is upper-cased", () => {
  const r = hirePackageSchema.safeParse(valid);
  assert.ok(r.success, JSON.stringify(r.error?.issues));
  assert.equal(r.data.currency, "USD");
});
check("a quote with amounts is refused", () => assert.ok(errorsOf({ price_mode: "quote" }).price_min));
check("a quote without amounts passes, with or without a currency", () => {
  assert.deepEqual(errorsOf({ price_mode: "quote", price_min: null, price_max: null, currency: null }), {});
});
check("a figure needs a currency", () => assert.ok(errorsOf({ currency: null }).currency));
check("a figure needs an amount", () => assert.ok(errorsOf({ price_mode: "fixed", price_min: null, price_max: null }).price_min));
check("a range needs its top, higher than its bottom", () => {
  assert.ok(errorsOf({ price_max: null }).price_max);
  assert.ok(errorsOf({ price_max: 2000 }).price_max);
  assert.ok(errorsOf({ price_max: 1500 }).price_max);
});
check("a fixed price or 'from' has one amount only", () => {
  assert.ok(errorsOf({ price_mode: "fixed" }).price_max);
  assert.deepEqual(errorsOf({ price_mode: "from", price_max: null }), {});
});
check("negative amounts are refused", () => assert.ok(errorsOf({ price_min: -1 }).price_min));
check("currency codes are three letters", () => {
  assert.ok(errorsOf({ currency: "US" }).currency);
  assert.ok(errorsOf({ currency: "$$$" }).currency);
});
check("billing frequency must be a known one", () => assert.ok(errorsOf({ billing: "fortnight" }).billing));
check("the longest period can't be shorter than the shortest", () => assert.ok(errorsOf({ duration_min: 6, duration_max: 3 }).duration_max));
check("periods are whole positive numbers", () => {
  assert.ok(errorsOf({ duration_min: 0 }).duration_min);
  assert.ok(errorsOf({ duration_min: 1.5 }).duration_min);
});
check("an open-ended period is allowed", () => assert.deepEqual(errorsOf({ duration_max: null }), {}));
check("hours need how often they apply, and the reverse", () => {
  assert.ok(errorsOf({ hours_per: null }).included_hours);
  assert.ok(errorsOf({ included_hours: null }).included_hours);
  assert.deepEqual(errorsOf({ included_hours: null, hours_per: null }), {});
});
check("availability must be open, limited or closed", () => assert.ok(errorsOf({ availability: "soon" }).availability));
check("work type and arrangement must be known ones", () => {
  assert.ok(errorsOf({ work_type: "agency" }).work_type);
  assert.ok(errorsOf({ engagement_type: "yearly" }).engagement_type);
});
check("visibility and featured are true or false", () => assert.ok(errorsOf({ published: "yes" }).published));
check("new packages need a clean short name", () => {
  assert.equal(newHirePackageSchema.safeParse({ slug: "saas-upgrade" }).success, true);
  assert.equal(newHirePackageSchema.safeParse({ slug: "SaaS Upgrade" }).success, false);
});
check("arrangements need a name and a known id", () => {
  assert.equal(engagementTypeSchema.safeParse({ id: "weekly", label: "By the week", description: "", enabled: false }).success, true);
  assert.equal(engagementTypeSchema.safeParse({ id: "yearly", label: "By the year", description: "", enabled: true }).success, false);
  assert.equal(engagementTypeSchema.safeParse({ id: "weekly", label: "", description: "", enabled: true }).success, false);
});
check("the deposit default is a whole percent from 0 to 100", () => {
  assert.equal(commercialSettingsSchema.safeParse({ default_deposit_percent: 60, deposit_after_preview: true }).success, true);
  assert.equal(commercialSettingsSchema.safeParse({ default_deposit_percent: 101, deposit_after_preview: true }).success, false);
  assert.equal(commercialSettingsSchema.safeParse({ default_deposit_percent: 60.5, deposit_after_preview: true }).success, false);
});
check("the schema has no field that could hold a catalogue product or its price", () => {
  const keys = Object.keys(hirePackageSchema.def?.in?.shape ?? hirePackageSchema.shape ?? hirePackageSchema._def?.schema?.shape ?? valid);
  assert.ok(!keys.some((k) => /product|deposit|payment/.test(k)), keys.join());
});

console.log(`\n${passed} checks passed`);
