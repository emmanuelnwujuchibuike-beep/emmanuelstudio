import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { signOutAdmin } from "@/features/auth/actions";
import { TwoStepCode, TwoStepSetupFlow } from "@/features/auth/components/two-step-form";
import { getAdminSession } from "@/lib/auth/admin";
import { getSafeRedirectPath } from "@/lib/security";

export const metadata: Metadata = { title: "Two-step sign-in" };

/**
 * The second step of admin sign-in: an authenticator code. Reached only after
 * the password step; anyone else is sent back to sign-in.
 */
export default function TwoStepPage({ searchParams }: PageProps<"/admin/two-step">) {
  return (
    <div className="flex min-h-dvh items-center justify-center px-gutter py-section-sm">
      <Card className="flex w-full max-w-md flex-col gap-8 p-[clamp(1.5rem,4vw,2.5rem)]">
        <div className="flex flex-col gap-2">
          <p className="type-label text-ink-muted">
            <span className="text-champagne">●</span>&nbsp;&nbsp;Administration
          </p>
          <h1 className="type-h3">Two-step sign-in</h1>
        </div>
        <Suspense fallback={<Skeleton className="h-40" />}>
          <TwoStepGate searchParams={searchParams} />
        </Suspense>
      </Card>
    </div>
  );
}

async function TwoStepGate({ searchParams }: { searchParams: PageProps<"/admin/two-step">["searchParams"] }) {
  const params = await searchParams;
  const next = getSafeRedirectPath(typeof params.next === "string" ? params.next : undefined, "/admin/brand");
  const session = await getAdminSession();

  if (session.status === "admin") redirect(next);
  if (session.status !== "two-step") redirect(`/admin/sign-in?next=${encodeURIComponent(next)}`);

  return (
    <div className="flex flex-col gap-6">
      {session.enrolled ? <TwoStepCode next={next} /> : <TwoStepSetupFlow next={next} />}
      <form action={signOutAdmin}>
        <button type="submit" className="type-body-sm text-ink-muted underline underline-offset-4 hover:text-champagne">
          Sign out{session.email ? ` (${session.email})` : ""}
        </button>
      </form>
    </div>
  );
}
