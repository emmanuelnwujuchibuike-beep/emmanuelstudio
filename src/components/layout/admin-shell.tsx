import { LogOut, Menu } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { NavLink } from "@/components/navigation/nav-link";
import { signOutAdmin } from "@/features/auth/actions";
import { AdminMenu } from "./admin-menu";
import { adminNav } from "./admin-nav";

function AdminNavGroups({ className }: { className?: string }) {
  return (
    <div className={className}>
      {adminNav.map((group) => (
        <div key={group.title} className="flex flex-col gap-1">
          <p className="type-meta px-3 pb-1 text-ink-muted">{group.title}</p>
          <ul className="flex flex-col">
            {group.items.map(({ href, label, icon: Icon, nested }) => (
              <li key={href}>
                <NavLink
                  href={href}
                  matchNested={nested}
                  className="w-full rounded-md! py-1.5! aria-[current=page]:bg-surface"
                >
                  <Icon className="size-4 shrink-0" aria-hidden />
                  <span className="truncate">{label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/**
 * Administration chrome: a slim top bar (name, account) and the sections,
 * grouped. Wide screens keep the groups in a sidebar; narrow ones open them
 * from a Sections menu (a <details>, so it needs no JavaScript).
 */
export function AdminShell({
  email,
  children,
}: {
  email: string | null;
  children: ReactNode;
}) {
  return (
    <div data-admin-theme="carton" className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-(--z-header) border-b border-line bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-site items-center gap-4 px-gutter py-3">
          <Link href="/admin" className="type-label shrink-0 text-ink">
            <span className="text-champagne">●</span>&nbsp;&nbsp;Admin
          </Link>
          <AdminMenu
            summary={
              <summary className="type-body-sm inline-flex cursor-pointer list-none items-center gap-2 rounded-full border border-line px-3 py-2 text-ink-secondary hover:text-ink [&::-webkit-details-marker]:hidden">
                <Menu className="size-4" aria-hidden />
                Sections
              </summary>
            }
          >
            <nav
              aria-label="Administration"
              className="absolute top-full left-0 mt-2 max-h-[75dvh] w-72 overflow-y-auto rounded-lg border border-line bg-canvas p-3 shadow-lg"
            >
              <AdminNavGroups className="flex flex-col gap-4" />
            </nav>
          </AdminMenu>
          <span className="flex-1" />
          <div className="flex shrink-0 items-center gap-3">
            {email ? (
              <span className="type-meta hidden max-w-56 truncate text-ink-muted md:inline">
                {email}
              </span>
            ) : null}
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
      <div className="mx-auto flex w-full max-w-site flex-1 gap-10 px-gutter">
        <nav
          aria-label="Administration"
          className="sticky top-16 hidden max-h-[calc(100dvh-4rem)] w-60 shrink-0 self-start overflow-y-auto py-10 lg:block"
          data-admin-nav
        >
          <AdminNavGroups className="flex flex-col gap-6" />
        </nav>
        <div className="min-w-0 flex-1 py-10">{children}</div>
      </div>
    </div>
  );
}
