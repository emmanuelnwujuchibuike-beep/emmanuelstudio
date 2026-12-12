/**
 * Public-site navigation: the single source for the header, mobile menu and
 * footer. Routes that later stages build out (work, products, services…)
 * already exist as placeholders, so every link here resolves.
 *
 * Admin (/admin) and client-portal (/client) navigation are separate and must
 * never be added here.
 */

export interface NavItem {
  label: string;
  href: string;
  /** One-line description, used in the mobile menu. */
  description?: string;
}

/** The header's links. The logo goes home, so Home is not repeated here. */
export const primaryNav: readonly NavItem[] = [
  { label: "Work", href: "/work", description: "Selected projects and case studies" },
  { label: "Products", href: "/products", description: "Paid projects, ready to order" },
  { label: "Services", href: "/services", description: "What I design and build" },
  { label: "Hire me", href: "/hire", description: "Your developer, for as long as you need" },
  { label: "Collaborate", href: "/collaborate", description: "Partnerships and joint products" },
  { label: "About", href: "/about", description: "Background and approach" },
  { label: "Contact", href: "/contact", description: "Start a conversation" },
];

/** The mobile menu adds Home first and Improve before About. */
export const mobileNav: readonly NavItem[] = [
  { label: "Home", href: "/" },
  ...primaryNav.slice(0, 5),
  { label: "Improve a product", href: "/improve", description: "Repair, redesign or upgrade what you have" },
  ...primaryNav.slice(5),
];

/** Always in sight on phones and tablets, beside the menu button. */
export const hireCta: NavItem = { label: "Hire me", href: "/hire" };

/** The one call to action that appears in the header, menu and footer. */
export const primaryCta: NavItem = { label: "Start a project", href: "/start-a-project" };

export interface FooterColumn {
  title: string;
  links: readonly NavItem[];
}

/**
 * Footer link columns. Service and project entries point at their section
 * pages until the catalogues are built; later stages can replace these with
 * data-driven lists.
 */
export const footerColumns: readonly FooterColumn[] = [
  {
    title: "Studio",
    links: primaryNav.filter((item) => item.href !== "/"),
  },
  {
    title: "Services",
    links: [
      { label: "All services", href: "/services" },
      { label: "Start a project", href: "/start-a-project" },
      { label: "Hire me", href: "/hire" },
      { label: "Improve a product", href: "/improve" },
      { label: "Collaborate", href: "/collaborate" },
    ],
  },
  {
    title: "Projects",
    links: [
      { label: "Selected work", href: "/work" },
      { label: "Products", href: "/products" },
    ],
  },
];

export const legalNav: readonly NavItem[] = [
  { label: "Privacy policy", href: "/privacy" },
  { label: "Terms of service", href: "/terms" },
];
