import {
  Link2,
  Activity,
  BriefcaseBusiness,
  CalendarRange,
  Compass,
  Film,
  FolderKanban,
  Home,
  ImageIcon,
  Inbox,
  LayoutGrid,
  LayoutList,
  Package,
  Palette,
  Search,
  type LucideIcon,
} from "lucide-react";

export interface AdminNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Child routes highlight this link too. */
  nested: boolean;
}

/**
 * Admin sections, grouped by what they are for. Only working screens are
 * listed: nothing here leads to a page that doesn't exist yet.
 */
export const adminNav: { title: string; items: AdminNavItem[] }[] = [
  { title: "Overview", items: [{ href: "/admin", label: "Dashboard", icon: LayoutGrid, nested: false }] },
  {
    title: "Business",
    items: [
      { href: "/admin/inquiries", label: "Inquiries and bookings", icon: Inbox, nested: true },
      { href: "/admin/slots", label: "Production slots", icon: CalendarRange, nested: true },
      { href: "/admin/hire", label: "Hire Me", icon: BriefcaseBusiness, nested: true },
    ],
  },
  {
    title: "Content",
    items: [
      { href: "/admin/portfolio", label: "Portfolio", icon: FolderKanban, nested: true },
      { href: "/admin/motion-graphics", label: "Motion graphics films", icon: Film, nested: true },
      { href: "/admin/products", label: "Products", icon: Package, nested: true },
      { href: "/admin/services", label: "Services", icon: LayoutList, nested: true },
      { href: "/admin/content/homepage", label: "Homepage", icon: Home, nested: true },
      { href: "/admin/content/navigation", label: "Navigation and footer", icon: Compass, nested: true },
      { href: "/admin/link-hub", label: "Link Hub", icon: Link2, nested: true },
    ],
  },
  { title: "Brand", items: [{ href: "/admin/brand", label: "Identity, contact and social", icon: Palette, nested: true }] },
  {
    title: "Configuration",
    items: [
      { href: "/admin/content/seo", label: "Pages and SEO", icon: Search, nested: true },
      { href: "/admin/media", label: "Media library", icon: ImageIcon, nested: true },
      { href: "/admin/activity", label: "Activity log", icon: Activity, nested: true },
    ],
  },
];
