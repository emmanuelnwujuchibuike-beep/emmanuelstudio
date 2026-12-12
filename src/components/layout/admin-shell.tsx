import { BriefcaseBusiness, CalendarRange, Film, Inbox, LayoutGrid, LayoutList, LogOut, Palette } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { NavLink } from "@/components/navigation/nav-link";
import { signOutAdmin } from "@/features/auth/actions";

const items = [
  { href: "/admin", label: "Overview", icon: LayoutGrid, nested: false },
  { href: "/admin/inquiries", label: "Inquiries", icon: Inbox, nested: true },
  { href: "/admin/slots", label: "Production slots", icon: CalendarRange, nested: true },
  { href: "/admin/brand", label: "Brand identity", icon: Palette, nested: true },
  { href: "/admin/motion-graphics", label: "Motion graphics", icon: Film, nested: true },
  { href: "/admin/services", label: "Services", icon: LayoutList, nested: true },
  { href: "/admin/hire", label: "Hire Me", icon: BriefcaseBusiness, nested: true },
] as const;

/** Administration chrome: compact top bar, section links, account. */
export function AdminShell({ email, children }: { email: string | null; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-(--z-header) border-b border-line bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-site items-center gap-4 px-gutter py-3">
          <Link href="/admin" className="type-label shrink-0 text-ink">
            <span className="text-champagne">●</span>&nbsp;&nbsp;Admin
          </Link>
          <nav aria-label="Administration" className="-mx-2 flex min-w-0 flex-1 gap-1 overflow-x-auto">
            {items.map(({ href, label, icon: Icon, nested }) => (
              <NavLink key={href} href={href} matchNested={nested} className="shrink-0">
                <Icon className="size-4" aria-hidden />
                <span className="max-sm:sr-only">{label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-3">
            {email ? <span className="type-meta hidden max-w-48 truncate text-ink-muted md:inline">{email}</span> : null}
            <form action={signOutAdmin}>
              <button
                type="submit"
                className="type-body-sm inline-flex items-center gap-2 rounded-full px-3 py-2 text-ink-secondary transition-colors hover:bg-surface hover:text-ink"
              >
                <LogOut className="size-4" aria-hidden />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </form>
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-site flex-1 px-gutter py-10">{children}</div>
    </div>
  );
}
