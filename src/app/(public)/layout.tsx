import { FloatingLayer } from "@/components/layout/floating-layer";
import { ScrollState } from "@/components/layout/scroll-state";
import { SiteFooter } from "@/components/layout/site-footer";
import { AnchorScroll } from "@/components/navigation/anchor-scroll";
import { BackToTop } from "@/components/navigation/back-to-top";
import { SiteHeader } from "@/components/navigation/site-header";
import { getBrand } from "@/features/branding/server";

/**
 * Public site shell (Server Component): header → main → footer, plus the
 * floating layer. Persists across public navigations — only the page inside
 * `template.tsx` transitions. Admin and client-portal areas have their own
 * layouts and never render this navigation.
 */
export default async function PublicLayout({ children }: LayoutProps<"/">) {
  const brand = await getBrand();
  return (
    <>
      <ScrollState />
      <AnchorScroll />
      <SiteHeader brand={brand} />
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        {children}
      </main>
      <SiteFooter brand={brand} />
      <FloatingLayer>
        <BackToTop />
      </FloatingLayer>
    </>
  );
}
