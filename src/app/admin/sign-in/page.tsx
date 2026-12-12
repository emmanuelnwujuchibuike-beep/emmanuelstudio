import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { signOutAdmin } from "@/features/auth/actions";
import { getAdminSession } from "@/lib/auth/admin";
import { getSafeRedirectPath } from "@/lib/security";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }: PageProps<"/admin/sign-in">) {
  return (
    <div className="flex min-h-dvh items-center justify-center px-gutter py-section-sm">
      <Card className="flex w-full max-w-md flex-col gap-8 p-[clamp(1.5rem,4vw,2.5rem)]">
        <div className="flex flex-col gap-2">
          <p className="type-label text-ink-muted">
            <span className="text-champagne">●</span>&nbsp;&nbsp;Administration
          </p>
          <h1 className="type-h3">Sign in</h1>
        </div>
        <Suspense fallback={<SignInSkeleton />}>
          <SignInGate searchParams={searchParams} />
        </Suspense>
      </Card>
    </div>
  );
}

async function SignInGate({ searchParams }: { searchParams: PageProps<"/admin/sign-in">["searchParams"] }) {
  const params = await searchParams;
  const next = getSafeRedirectPath(typeof params.next === "string" ? params.next : undefined, "/admin/brand");
  const session = await getAdminSession();

  if (session.status === "admin") redirect(next);
  if (session.status === "two-step") redirect(`/admin/two-step?next=${encodeURIComponent(next)}`);

  if (session.status === "unconfigured") {
    return (
      <p className="type-body-sm text-ink-secondary">
        Supabase is not configured, so administrator sign-in is unavailable. Add the Supabase
        variables to <code className="text-champagne">.env.local</code> and restart the server.
      </p>
    );
  }

  if (session.status === "forbidden") {
    return (
      <div className="flex flex-col gap-5">
        <p role="alert" className="type-body-sm text-ink-secondary">
          You are signed in{session.email ? ` as ${session.email}` : ""}, but this account does not
          have administrator access.
        </p>
        <form action={signOutAdmin}>
          <button type="submit" className="type-body-sm text-ink underline underline-offset-4 hover:text-champagne">
            Sign out
          </button>
        </form>
      </div>
    );
  }

  return <SignInForm next={next} />;
}

function SignInSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <Skeleton className="h-12" />
      <Skeleton className="h-12" />
      <Skeleton className="h-11 rounded-full" />
    </div>
  );
}
