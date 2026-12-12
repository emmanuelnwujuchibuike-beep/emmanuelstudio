import type { Metadata } from "next";
import { ArrowRight, BriefcaseBusiness, CalendarRange, Film, Inbox, LayoutList, Palette } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Overview" };

const sections = [
  {
    href: "/admin/inquiries",
    title: "Inquiries",
    description: "Requests from the site: projects, hiring, collaborations, improvements and film bookings.",
    icon: Inbox,
  },
  {
    href: "/admin/slots",
    title: "Production slots",
    description: "When commercial films can be made, how many at once, and how long a slot is held.",
    icon: CalendarRange,
  },
  {
    href: "/admin/brand",
    title: "Brand identity",
    description: "Name, assets, contact, SEO and regional settings.",
    icon: Palette,
  },
  {
    href: "/admin/motion-graphics",
    title: "Motion graphics",
    description: "Upload the videos shown on the Work page.",
    icon: Film,
  },
  {
    href: "/admin/services",
    title: "Services",
    description: "The service pages: words, order, visibility and links.",
    icon: LayoutList,
  },
  {
    href: "/admin/hire",
    title: "Hire Me",
    description: "Engagement arrangements, packages, budgets and deposit defaults.",
    icon: BriefcaseBusiness,
  },
];

export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<Skeleton className="h-40 max-w-xl" />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  await requireAdmin();
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="type-label text-ink-muted">Administration</p>
        <h1 className="type-h2">Overview</h1>
      </div>
      <ul className="flex max-w-xl flex-col gap-4">
        {sections.map(({ href, title, description, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="group flex items-center gap-5 rounded-lg border border-line bg-surface p-card transition-colors hover:border-line-accent"
            >
              <Icon className="size-6 shrink-0 text-champagne" aria-hidden />
              <span className="flex flex-1 flex-col gap-1">
                <span className="type-h3">{title}</span>
                <span className="type-body-sm text-ink-secondary">{description}</span>
              </span>
              <ArrowRight className="size-5 shrink-0 text-ink-muted transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <p className="type-body-sm text-ink-muted">More sections arrive in later stages.</p>
    </div>
  );
}
