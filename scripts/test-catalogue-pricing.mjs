// Unit checks for the catalogue's price rules (src/features/products/pricing.ts).
// Pure functions only, so this runs without the site or the database:
//   node --experimental-strip-types scripts/test-catalogue-pricing.mjs
import assert from "node:assert/strict";

const { formatMoney, priceText, packageTotal, moneyText, isOpen } = await import("../src/features/products/pricing.ts");

let passed = 0;
const check = (name, fn) => {
  fn();
  passed++;
  console.log(`  ok  ${name}`);
};

const pricing = (over = {}) => ({ model: "fixed", amount: 2000, currency: "USD", originalAmount: null, intervalLabel: null, note: null, ...over });
const part = (id, over = {}) => ({
  id, name: id, description: null, category: "other", quantity: 1, specification: [], inclusion: "optional",
  extra: { amount: null, currency: null }, dependsOn: null, linkedSlug: null, promotion: null, ...over,
});

check("formats whole amounts without pence", () => assert.equal(formatMoney(1200, "USD"), "US$1,200"));
check("keeps pence when there are some", () => assert.equal(formatMoney(99.5, "GBP"), "£99.50"));
check("formats another currency", () => assert.equal(formatMoney(250000, "NGN").replace(/\s/g, " "), "NGN 250,000"));

check("no pricing row: price on request", () => assert.equal(priceText(null).main, "Price on request"));
check("custom quote never shows a figure", () => {
  const t = priceText(pricing({ model: "custom-quote", amount: null, currency: null }));
  assert.equal(t.main, "Custom quote");
  assert.equal(t.hasAmount, false);
});
check("enquiry only", () => assert.equal(priceText(pricing({ model: "enquiry-only", amount: null })).main, "On enquiry"));
check("a model with no amount yet is quoted, not zero", () => assert.equal(priceText(pricing({ model: "starting", amount: null })).main, "Custom quote"));
check("monthly with no amount", () => assert.equal(priceText(pricing({ model: "monthly", amount: null })).main, "Monthly plan, quoted"));
check("starting price", () => assert.equal(priceText(pricing({ model: "starting" })).main, "From US$2,000"));
check("monthly price has a suffix", () => assert.equal(priceText(pricing({ model: "monthly", amount: 150 })).suffix, "a month"));
check("hourly price has a suffix", () => assert.equal(priceText(pricing({ model: "hourly", amount: 40 })).suffix, "an hour"));
check("a genuine discount shows the original", () => assert.equal(priceText(pricing({ originalAmount: 2500 })).was, "US$2,500"));
check("a fake 'discount' (original not higher) is hidden", () => assert.equal(priceText(pricing({ originalAmount: 2000 })).was, null));

const parts = [
  part("website", { inclusion: "included" }),
  part("videos", { inclusion: "included", quantity: 3 }),
  part("extra-video", { extra: { amount: 400, currency: "USD" } }),
  part("maintenance", { extra: { amount: 120, currency: "USD" } }),
  part("unpriced"),
  part("euro", { extra: { amount: 50, currency: "EUR" } }),
];

check("nothing chosen: the package price", () => assert.deepEqual(packageTotal(pricing(), parts, new Set()), { amount: 2000, currency: "USD", unpriced: [] }));
check("included parts are never added again", () =>
  assert.equal(packageTotal(pricing(), parts, new Set(["website", "videos"])).amount, 2000));
check("optional parts add once each", () =>
  assert.equal(packageTotal(pricing(), parts, new Set(["extra-video", "maintenance"])).amount, 2520));
check("an unpriced choice makes the total quoted", () => {
  const t = packageTotal(pricing(), parts, new Set(["extra-video", "unpriced"]));
  assert.equal(t.amount, null);
  assert.deepEqual(t.unpriced, ["unpriced"]);
});
check("different currencies are never added", () => assert.equal(packageTotal(pricing(), parts, new Set(["euro"])).amount, null));
check("a custom-quote package has no total", () =>
  assert.equal(packageTotal(pricing({ model: "custom-quote", amount: null }), parts, new Set(["extra-video"])).amount, null));
check("no rounding drift", () =>
  assert.equal(packageTotal(pricing({ amount: 0.1 }), [part("a", { extra: { amount: 0.2, currency: "USD" } })], new Set(["a"])).amount, 0.3));

check("an unpriced option reads as quoted", () => assert.equal(moneyText({ amount: null, currency: null }), "Priced in your quote"));
check("a priced option shows a plus", () => assert.equal(moneyText({ amount: 400, currency: "USD" }), "+ US$400"));

const base = { availability: "enquiry", expired: false, slotsRemaining: null };
check("open by default", () => assert.equal(isOpen(base), true));
check("unavailable is closed", () => assert.equal(isOpen({ ...base, availability: "unavailable" }), false));
check("expired is closed", () => assert.equal(isOpen({ ...base, expired: true }), false));
check("no places left is closed", () => assert.equal(isOpen({ ...base, slotsRemaining: 0 }), false));

console.log(`\n${passed} passed`);
