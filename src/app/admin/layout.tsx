import "@/styles/full.css";
import type { Metadata } from "next";

/**
 * Administration boundary. Never indexed. Authorisation is enforced in
 * (protected)/ — server-side on every page and Server Action — and again by
 * Row Level Security in the database.
 */
export const metadata: Metadata = {
  title: { default: "Administration", template: "%s — Administration" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main-content" className="flex flex-1 flex-col">
      {children}
    </main>
  );
}
