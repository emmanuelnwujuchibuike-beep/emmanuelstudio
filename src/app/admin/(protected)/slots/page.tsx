import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { bookingSettings, listSlots } from "@/features/inquiries/admin-queries";
import { SlotManager } from "@/features/inquiries/components/admin/slot-manager";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Production slots" };

export default function SlotsPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="type-h2">Production slots</h1>
        <p className="type-body max-w-prose text-ink-secondary">
          The periods when commercial films can be made. Visitors see open slots with places left; the database refuses a booking when a slot is full or closed, even if two people book at once.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-64" />}>
        <Slots />
      </Suspense>
    </div>
  );
}

async function Slots() {
  await requireAdmin();
  const [slots, settings] = await Promise.all([listSlots(), bookingSettings()]);
  return <SlotManager slots={slots.map((s) => ({ id: s.id, startsOn: s.starts_on, days: s.days, capacity: s.capacity, blocked: s.blocked, note: s.note ?? "", used: s.used }))} settings={settings} />;
}
