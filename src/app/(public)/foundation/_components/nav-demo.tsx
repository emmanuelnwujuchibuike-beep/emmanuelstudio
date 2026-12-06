"use client";

import { NavLink } from "@/components/navigation/nav-link";

export function NavDemo() {
  return (
    <nav aria-label="Navigation sample" className="surface-glass inline-flex flex-wrap items-center gap-1 rounded-full p-1.5">
      <NavLink href="/">Home</NavLink>
      <NavLink href="/foundation">Foundation</NavLink>
      <NavLink href="/foundation#typography">Typography</NavLink>
      <NavLink href="/foundation#forms">Forms</NavLink>
    </nav>
  );
}
