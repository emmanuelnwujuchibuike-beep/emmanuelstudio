import "server-only";

import { budgetText } from "@/features/hiring/budget";
import { getHireCatalogue } from "@/features/hiring/queries";
import { enquiryFieldLabels } from "@/features/products/enquiry";
import { isOpen, moneyText, priceText } from "@/features/products/pricing";
import { getOfferings } from "@/features/products/queries";
import type { Offering } from "@/features/products/types";
import type { OfferingChoice, PackageChoice } from "./components/inquiry-form";

const priceLine = (o: Offering) => {
  const p = priceText(o.pricing);
  return [p.main, p.suffix].filter(Boolean).join(" ");
};

const toChoice = (o: Offering): OfferingChoice => ({
  slug: o.slug,
  name: o.name,
  // The catalogue's own words: a figure when one is set, otherwise "Custom quote" or "On enquiry".
  price: priceLine(o),
  included: o.components.filter((c) => c.inclusion === "included").map((c) => (c.quantity > 1 ? `${c.quantity} × ${c.name}` : c.name)),
  optional: o.components.filter((c) => c.inclusion === "optional").map((c) => ({ id: c.id, name: c.name, price: moneyText(c.extra) })),
  questions: o.enquiryFields.filter((f) => enquiryFieldLabels[f]).map((f) => ({ name: f, label: enquiryFieldLabels[f]! })),
});

/** Paid projects: every open offering and package in the catalogue (Part 07). */
export async function projectChoices(): Promise<OfferingChoice[]> {
  return (await getOfferings()).filter(isOpen).map(toChoice);
}

/** Video bookings: commercial film offerings, and packages that contain a film. */
export async function videoChoices(): Promise<OfferingChoice[]> {
  return (await getOfferings())
    .filter(isOpen)
    .filter((o) => o.offeringType === "motion-graphics" || (o.kind === "bundle" && o.components.some((c) => c.linkedSlug === "commercial-video" || /video|film/i.test(c.name))))
    .map(toChoice);
}

/** Hire Me: published packages and switched-on arrangements (Part 10). */
export async function hireChoices(): Promise<{ packages: PackageChoice[]; engagements: { id: string; label: string }[] }> {
  const { packages, types } = await getHireCatalogue();
  return {
    packages: packages.filter((p) => p.availability !== "closed").map((p) => ({ slug: p.slug, title: p.title, budget: budgetText(p.budget).hasFigure ? budgetText(p.budget).main : "", engagement: p.engagement.id })),
    engagements: types.map((t) => ({ id: t.id, label: t.label })),
  };
}
