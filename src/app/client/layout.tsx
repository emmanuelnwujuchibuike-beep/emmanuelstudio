import type { Metadata } from "next";

/**
 * Client portal boundary. Kept separate from the public site so it can have its
 * own shell, navigation and — in a later stage — a server-side
 * authorisation check that runs before any child renders.
 * Never indexed by search engines.
 */
export const metadata: Metadata = {
  title: { default: "Client portal", template: `%s — Client portal` },
  robots: { index: false, follow: false },
};

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main-content" className="flex flex-1 flex-col">
      {children}
    </main>
  );
}
