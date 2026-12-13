import { BarChart3, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getBrand } from "@/features/branding/server";
import { getContentForAdmin } from "@/features/content/queries";
import { LinkHubEditor } from "@/features/link-hub/components/admin/link-hub-editor";
import { defaultLinkHub, linkHubUrl, mainSiteUrl } from "@/features/link-hub/defaults";
import type { LinkHubContent } from "@/features/link-hub/types";
import { getMediaLibrary } from "@/features/media/library";
import { getOfferings } from "@/features/products/queries";
import { getProjects } from "@/features/projects/queries";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Link Hub" };

export default function LinkHubAdminPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="type-label text-ink-muted">Content</p>
        <h1 className="type-h2">Link Hub</h1>
        <p className="type-body-sm max-w-prose text-ink-secondary">
          The link page at {linkHubUrl().host}: profile, links and look. Changes are a draft until you publish them.
        </p>
        <div className="flex flex-wrap gap-4 pt-1">
          <Link href="/admin/link-hub/analytics" className="type-body-sm inline-flex items-center gap-1.5 text-ink-secondary hover:text-ink">
            <BarChart3 className="size-4" aria-hidden /> Analytics
          </Link>
          <a href={linkHubUrl().toString()} target="_blank" rel="noopener" className="type-body-sm inline-flex items-center gap-1.5 text-ink-secondary hover:text-ink">
            <ExternalLink className="size-4" aria-hidden /> Open the live page
          </a>
        </div>
      </div>
      <Suspense fallback={<Skeleton className="h-[70vh] w-full" />}>
        <Editor />
      </Suspense>
    </div>
  );
}

async function Editor() {
  await requireAdmin();
  const [s, brand, library, offerings, projects] = await Promise.all([getContentForAdmin("link-hub"), getBrand(), getMediaLibrary(), getOfferings(), getProjects()]);
  if (s.error) return <p role="alert">{s.error}</p>;
  const stored = s.draft as Partial<LinkHubContent>;
  const initial = stored && Object.keys(stored).length ? ({ ...defaultLinkHub(brand), ...stored } as LinkHubContent) : defaultLinkHub(brand);
  return (
    <LinkHubEditor
      initial={initial}
      state={{ hasDraft: s.hasDraft, hasLive: s.hasLive, draftUpdatedAt: s.draftUpdatedAt, publishedAt: s.publishedAt }}
      media={library.items}
      products={offerings.map((o) => ({ slug: o.slug, name: o.name }))}
      projects={projects.map((p) => ({ slug: p.slug, name: p.title }))}
      siteUrl={mainSiteUrl().toString()}
      brandAvatar={brand.assets.profileImage}
    />
  );
}
