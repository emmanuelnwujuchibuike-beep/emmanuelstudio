import type { HomepageContent } from "./types";

export const homeRoutes = {
  start: "/start-a-project",
  hire: "/hire",
  collaborate: "/collaborate",
  improve: "/improve",
} as const;

/** Built-in homepage content, until Part 12 makes it editable. */
export const defaultHomepage: HomepageContent = {
  sections: [
    {
      id: "hero",
      visible: true,
      order: 10,
      heading: { text: "", accent: null }, // The hero statement lives in hero-content.ts.
      description: null,
      cta: { label: "Explore my work", href: "/work" },
      secondaryCta: { label: "Start a project", href: homeRoutes.start },
    },
    {
      id: "introduction",
      visible: true,
      order: 20,
      heading: {
        text: "Some people bring me an idea. Others bring a product that needs work.",
        accent: "I take on both.",
      },
      description:
        "I design, develop and improve websites, applications and digital products, produce the videos that promote them, and advise on the technical decisions behind them.",
      cta: null,
      secondaryCta: null,
    },
    {
      id: "work",
      visible: true,
      // Straight after the hero: the work is the first thing people scroll to.
      order: 15,
      heading: { text: "Selected", accent: "work" },
      description: null,
      cta: { label: "Go to the work page", href: "/work" },
      secondaryCta: null,
    },
    {
      id: "build",
      visible: true,
      order: 40,
      heading: { text: "What I", accent: "build" },
      description: null,
      cta: { label: "See products", href: "/products" },
      secondaryCta: { label: "See work", href: "/work" },
    },
    {
      id: "services",
      visible: true,
      order: 50,
      heading: { text: "You don’t have to", accent: "start from scratch." },
      description:
        "Bring an idea, or bring the website or application you already run. Find your situation below and you’ll see where I come in.",
      cta: { label: "Explore services", href: "/services" },
      secondaryCta: null,
    },
    {
      id: "hire",
      visible: true,
      order: 60,
      heading: { text: "Hire me", accent: "your way." },
      description:
        "Take me on for a whole project, a regular slot each week or a single hour. We agree the scope and terms before any work begins.",
      cta: { label: "Explore hiring options", href: homeRoutes.hire },
      secondaryCta: null,
    },
    {
      id: "collaborate",
      visible: true,
      order: 70,
      heading: { text: "Let’s make something", accent: "neither of us would alone." },
      description:
        "I’m open to working alongside founders, agencies and technical teams who have part of the picture and want a partner for the rest.",
      cta: { label: "Let’s collaborate", href: homeRoutes.collaborate },
      secondaryCta: null,
    },
    {
      id: "improve",
      visible: true,
      order: 80,
      heading: { text: "Already have a website or application?", accent: "Let’s make it better." },
      description: "You keep what works. I repair, update and extend the rest, and stay on to look after it if you need me to.",
      cta: { label: "Improve my existing product", href: homeRoutes.improve },
      secondaryCta: null,
    },
    {
      id: "process",
      visible: true,
      order: 90,
      heading: { text: "From first conversation", accent: "to handover" },
      description: null,
      cta: null,
      secondaryCta: null,
    },
    {
      id: "about",
      visible: true,
      order: 100,
      heading: { text: "The person", accent: "you’ll work with" },
      description: null,
      cta: { label: "More about me", href: "/about" },
      secondaryCta: null,
    },
    {
      id: "closing",
      visible: true,
      order: 110,
      heading: { text: "Where would you like", accent: "to start?" },
      description: null,
      cta: null,
      secondaryCta: null,
    },
  ],
  introduction: {
    disciplines: [
      { title: "Web development", text: "Sites that load quickly, read clearly and stay easy to run." },
      { title: "Application development", text: "Software shaped around how your business actually works." },
      { title: "SaaS and digital products", text: "From an early version to something people can sign up for." },
      { title: "Existing product improvements", text: "Repairs, redesigns and new features for what you already have." },
      { title: "Commercial motion graphics", text: "Promotional videos, launch films and interface animation." },
      { title: "Technical consulting", text: "A clear recommendation before you commit time or budget." },
    ],
  },
  build: {
    types: [
      { figure: "website", title: "Websites", text: "Company sites, portfolios and landing pages." },
      { figure: "application", title: "Web applications", text: "Software in the browser, with accounts, data and permissions." },
      { figure: "saas", title: "SaaS platforms", text: "One product, many customers, each with their own workspace." },
      { figure: "commerce", title: "E-commerce platforms", text: "Catalogue, basket and checkout, ready to sell." },
      { figure: "business", title: "Business applications", text: "Internal systems that replace spreadsheets and manual steps." },
      { figure: "tool", title: "Custom digital tools", text: "Calculators, portals and automations built for one job." },
      { figure: "prototype", title: "Prototypes and MVPs", text: "A working first version to put in front of real people." },
    ],
  },
  hire: {
    engagements: [
      { cadence: "project", title: "Complete project", text: "I take it from brief to launch." },
      { cadence: "month", title: "Monthly development", text: "A set amount of development time every month." },
      { cadence: "week", title: "Weekly engagement", text: "Regular days each week alongside your team." },
      { cadence: "hour", title: "Hourly consulting", text: "Focused advice on one question or decision." },
      { cadence: "ongoing", title: "Ongoing support", text: "Fixes, updates and small improvements as they come up." },
      { cadence: "custom", title: "Custom engagement", text: "Something else in mind? Describe it and we’ll shape it." },
    ],
    emptyState: {
      title: "Packages and prices aren’t published yet",
      text: "Tell me what you need and I’ll reply with a proposal for your situation.",
    },
  },
  collaborate: {
    hiringIs: "You set the brief. I deliver it.",
    collaboratingIs: "We set the direction together, and both bring something to it.",
    opportunities: [
      "Startup collaborations",
      "Technology partnerships",
      "Joint product development",
      "Agency partnerships",
      "Technical partnerships",
      "Business and product collaborations",
      "Special technology projects",
    ],
  },
  improve: {
    fixes: [
      "Fix broken functionality",
      "Resolve bugs",
      "Modernize outdated interfaces",
      "Improve performance",
      "Add missing features",
      "Upgrade existing systems",
      "Improve security",
      "Maintain and support it",
    ],
  },
  process: {
    steps: [
      { title: "Discovery", text: "Understand the project and what the business needs from it." },
      { title: "Planning", text: "Define the scope, the requirements and the approach." },
      { title: "Design", text: "Settle the experience and the technical direction." },
      { title: "Development", text: "Build the solution, or improve the one you have." },
      { title: "Testing", text: "Check that it works, and that it works well." },
      { title: "Delivery", text: "Hand over the finished work and arrange support if you need it." },
    ],
  },
  about: {
    expertise: ["Websites", "Web applications", "SaaS and digital products", "Product improvement", "Motion graphics", "Technical consulting"],
  },
  closing: {
    paths: [
      { prompt: "I have an idea", text: "A new website, application or product.", cta: { label: "Start a project", href: homeRoutes.start } },
      { prompt: "I need a developer", text: "For a project, a month, a week or an hour.", cta: { label: "Hire me", href: homeRoutes.hire } },
      { prompt: "I want a partner", text: "For a venture, an agency or a shared product.", cta: { label: "Collaborate", href: homeRoutes.collaborate } },
      { prompt: "I have something that needs work", text: "A website or application to fix, update or maintain.", cta: { label: "Improve my product", href: homeRoutes.improve } },
    ],
  },
};
