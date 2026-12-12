import type { EngagementId, PathwayId } from "./types";

/**
 * The customer pathways. Each is its own existing route and system: buying a
 * defined project (the Part 07 catalogue), hiring for a period of time,
 * collaborating, or improving something that exists. Service pages only link
 * to them; nothing here takes an order, a booking or a price.
 */
export const pathways: Record<PathwayId, { label: string; href: string; action: string; text: string }> = {
  paid: {
    label: "Paid projects",
    href: "/products",
    action: "See projects and packages",
    text: "Buy a defined deliverable, a package or a single project. Prices and what each includes are on the product pages. Anything custom is quoted.",
  },
  hire: {
    label: "Hire me",
    href: "/hire",
    action: "Hire me",
    text: "Work with me over an agreed period: my time, skills and ongoing contribution to your team, product or platform.",
  },
  collaborate: {
    label: "Collaborate",
    href: "/collaborate",
    action: "Propose a collaboration",
    text: "Partnerships, joint products and creative or commercial collaborations. Every proposal is read, and none is accepted by default.",
  },
  improve: {
    label: "Improve a product",
    href: "/improve",
    action: "Improve what you have",
    text: "Repair, upgrade, redesign or maintain a website or application you already own.",
  },
};

/** How a piece of work can be arranged, and which pathway arranges it. */
export const engagements: Record<EngagementId, { label: string; text: string; href: string; via: string }> = {
  "defined-project": {
    label: "Defined project",
    text: "A set deliverable with a published scope, bought from the catalogue.",
    href: "/products",
    via: "Paid projects",
  },
  "custom-development": {
    label: "Custom development",
    text: "Requirements that don’t fit a package, scoped and quoted for you.",
    href: "/start-a-project",
    via: "Start a project",
  },
  "ongoing-maintenance": {
    label: "Ongoing maintenance",
    text: "Regular care for something already live: updates, fixes and support.",
    href: "/improve",
    via: "Improve a product",
  },
  "short-term": {
    label: "Short-term engagement",
    text: "Focused work or advice over days or weeks.",
    href: "/hire",
    via: "Hire me",
  },
  "long-term": {
    label: "Long-term engagement",
    text: "Working with your team over months, as part of how you build.",
    href: "/hire",
    via: "Hire me",
  },
  "commercial-production": {
    label: "Commercial production",
    text: "A film made to order, from the commercial video packages.",
    href: "/products/commercial-video",
    via: "Commercial video",
  },
};

export const engagementOrder = Object.keys(engagements) as EngagementId[];
export const pathwayOrder: PathwayId[] = ["paid", "hire", "collaborate", "improve"];
