import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getBrand } from "@/features/branding/server";
import { getContentForAdmin } from "@/features/content/queries";
import { HubView } from "@/features/link-hub/components/hub-view";
import { linkHubUrl } from "@/features/link-hub/defaults";
import { hubFrom, hubMediaUrl, resolveHub } from "@/features/link-hub/queries";
import type { LinkHubContent } from "@/features/link-hub/types";
import { requireAdmin } from "@/lib/auth/admin";
import "@/styles/link-hub.css";

const clock = () => Date.now();

export const metadata: Metadata = { title: "Link Hub preview", robots: { index: false, follow: false } };

/*
 * The saved draft, as visitors would see it. Admins only (outside the admin
 * shell so the page has the whole screen). With ?w=&h= it shows the page in a
 * frame of that size; the frame loads this same page without them.
 */
export default function LinkHubPreviewPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <Suspense fallback={null}>
      <Preview searchParams={searchParams} />
    </Suspense>
  );
}

async function Preview({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const q = await searchParams;
  const w = Number(q.w);
  const h = Number(q.h);
  if (w >= 320 && w <= 2560 && h >= 480 && h <= 1600) {
    return (
      <div className="flex min-h-dvh flex-col items-center gap-4 bg-canvas p-6">
        <div className="flex flex-wrap items-center gap-4">
          <strong className="type-body-sm">
            Draft preview · {w} × {h}
          </strong>
          {(
            [
              ["Phone", 390, 844],
              ["Tablet", 834, 1112],
              ["Desktop", 1440, 900],
            ] as const
          ).map(([n, pw, ph]) => (
            <Link key={n} href={`/admin/link-hub-preview?w=${pw}&h=${ph}`} className="type-body-sm text-ink-secondary underline-offset-4 hover:underline">
              {n}
            </Link>
          ))}
          <Link href="/admin/link-hub" className="type-body-sm text-ink-secondary underline-offset-4 hover:underline">
            Back to the editor
          </Link>
        </div>
        <iframe title="Link Hub draft" src="/admin/link-hub-preview" width={w} height={h} className="max-w-full rounded-xl border border-line bg-black" />
      </div>
    );
  }
  const [s, brand] = await Promise.all([getContentForAdmin("link-hub"), getBrand()]);
  const content = hubFrom(s.draft as Partial<LinkHubContent>, brand);
  const hub = resolveHub(content, brand, clock(), hubMediaUrl);
  return (
    <div className="relative min-h-dvh">
      {hub.skipped.length ? (
        <p role="note" className="type-body-sm relative z-10 bg-warning/20 p-3 text-center">
          Not shown (destination incomplete or not allowed): {hub.skipped.join(", ")}
        </p>
      ) : null}
      <HubView hub={hub} pageUrl={linkHubUrl().toString()} preview />
    </div>
  );
}
