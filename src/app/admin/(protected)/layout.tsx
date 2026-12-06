import { Suspense } from "react";
import { AdminShell } from "@/components/layout/admin-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth/admin";

/**
 * Every route in (protected) requires a verified administrator. The check
 * reads the session cookie, so it streams inside Suspense (Cache Components).
 * Pages and Server Actions repeat the check — layouts alone are not a
 * security boundary.
 */
export default function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}

async function AdminGate({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return <AdminShell email={admin.email}>{children}</AdminShell>;
}

function AdminLoading() {
  return (
    <div className="flex min-h-dvh flex-col gap-6 px-gutter py-10" aria-busy="true">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-64 w-full max-w-4xl" />
    </div>
  );
}
