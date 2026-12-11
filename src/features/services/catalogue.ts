import { motionLabel } from "@/features/projects/categories";
import type { ServiceGroup } from "./types";

/** Service categories until Part 09 moves them to the database. */
export const serviceGroups: ServiceGroup[] = [
  {
    id: "build",
    verb: "Build",
    situation: "You have an idea and nothing live yet.",
    services: [
      {
        slug: "website-development",
        name: "New website development",
        items: ["Business websites", "Corporate websites", "Portfolio websites", "Landing pages", "Custom websites"],
      },
      {
        slug: "application-development",
        name: "Application development",
        items: ["Web applications", "SaaS platforms", "Business applications", "Custom application development"],
      },
    ],
  },
  {
    id: "improve",
    verb: "Improve",
    situation: "You already own something, and it should be better.",
    services: [
      {
        slug: "website-improvement",
        name: "Existing website improvement",
        items: [
          "Redesign existing websites",
          "Upgrade existing websites",
          "Add new functionality",
          "Integrate third-party services",
          "Improve user experience",
          "Improve performance and accessibility",
        ],
      },
      {
        slug: "application-improvement",
        name: "Existing application improvement",
        items: [
          "Add features to existing applications",
          "Upgrade application architecture",
          "Improve interfaces",
          "Integrate APIs",
          "Refactor and improve existing systems",
        ],
      },
    ],
  },
  {
    id: "maintain",
    verb: "Maintain",
    situation: "It works, and it needs someone looking after it.",
    services: [
      {
        slug: "website-maintenance",
        name: "Website maintenance",
        items: ["Ongoing maintenance", "Bug fixes", "Security updates", "Performance checks", "Content updates", "Technical support"],
      },
      {
        slug: "application-maintenance",
        name: "Application maintenance",
        items: ["Application monitoring", "Bug fixes", "Dependency updates", "Security improvements", "Feature maintenance", "Technical support"],
      },
    ],
  },
  {
    // Its own bookable service: see docs/MOTION_GRAPHICS.md.
    id: "promote",
    verb: "Promote",
    situation: "You have something to sell, and people need to see it.",
    link: { label: "Watch the work", href: "/work#motion-graphics" },
    services: [
      {
        slug: "promotional-video",
        name: "Commercial video",
        items: [
          motionLabel("commercial-promos"),
          motionLabel("saas-promos"),
          motionLabel("website-app-promos"),
          motionLabel("launch-videos"),
          motionLabel("brand-ads"),
        ],
      },
      {
        slug: "motion-graphics",
        name: "Motion graphics",
        items: [
          motionLabel("ui-ux-animation"),
          motionLabel("product-features"),
          motionLabel("explainers"),
          motionLabel("custom-motion"),
        ],
      },
    ],
  },
  {
    id: "advise",
    verb: "Advise",
    situation: "You have a decision to make and want a technical opinion.",
    services: [
      {
        slug: "technical-consulting",
        name: "Technical consulting",
        items: ["Technical planning", "Architecture guidance", "Product development consulting", "Technical audits"],
      },
    ],
  },
];
