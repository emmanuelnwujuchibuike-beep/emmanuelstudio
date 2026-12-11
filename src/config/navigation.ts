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

export const primaryNav: readonly NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Work", href: "/work", description: "Selected projects and case studies" },
  { label: "Products", href: "/products", description: "Digital products and tools" },
  { label: "Services", href: "/services", description: "What I design and build" },
  { label: "About", href: "/about", description: "Background and approach" },
  { label: "Contact", href: "/contact", description: "Start a conversation" },
];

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
