"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteSlot, saveBookingSettings, saveSlot } from "../../admin-actions";

interface Slot {
  id: string;
  startsOn: string;
  days: number;
  capacity: number;
  blocked: boolean;
  note: string;
  used: number;
}

const field = "min-h-11 w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm";
const primary = "min-h-11 rounded-md bg-champagne px-4 text-sm font-medium text-canvas disabled:opacity-50";
const secondary = "min-h-11 rounded-md border border-line-strong px-4 text-sm disabled:opacity-50";

export function SlotManager({ slots, settings }: { slots: Slot[]; settings: { reservationHours: number; previewWatermark: boolean; depositPercent: number } }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const blank = { startsOn: "", days: 7, capacity: 1, blocked: false, note: "" };
  const [draft, setDraft] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [opts, setOpts] = useState({ reservationHours: settings.reservationHours, previewWatermark: settings.previewWatermark });

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, done: string, after?: () => void) =>
    start(async () => {
      const res = await fn();
      setMessage(res.ok ? { ok: true, text: done } : { ok: false, text: res.error ?? "That didn’t work." });
      if (res.ok) {
        after?.();
        router.refresh();
      }
    });

  return (
    <div className="grid gap-10 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <section className="flex flex-col gap-4" aria-labelledby="slot-list">
        <h2 id="slot-list" className="type-h3">
          Slots
        </h2>
        {slots.length ? (
          <ul className="flex flex-col gap-2" data-slot-list>
            {slots.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface p-4 text-sm" data-slot-row={s.id}>
                <span className="flex-1">
                  <strong>{new Date(`${s.startsOn}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric" })}</strong> · {s.days} days
                  <span className="block text-ink-secondary">
                    {s.used} of {s.capacity} taken{s.blocked ? " · closed" : ""}
                    {s.note ? ` · ${s.note}` : ""}
                  </span>
                </span>
                <button type="button" className={secondary} onClick={() => (setEditing(s.id), setDraft({ startsOn: s.startsOn, days: s.days, capacity: s.capacity, blocked: s.blocked, note: s.note }))}>
                  Edit
                </button>
                <button type="button" className={secondary} disabled={pending} onClick={() => run(() => saveSlot(s.id, { ...s, blocked: !s.blocked }), s.blocked ? "Slot reopened." : "Slot closed.")}>
                  {s.blocked ? "Reopen" : "Close"}
                </button>
                {s.used === 0 ? (
                  <button type="button" className={secondary} disabled={pending} onClick={() => run(() => deleteSlot(s.id), "Slot removed.")}>
                    Remove
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="type-body-sm text-ink-secondary">No slots yet. Until you add some, visitors send their brief and you offer a slot by hand.</p>
        )}
      </section>

      <aside className="flex flex-col gap-8">
        <section className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-card" aria-labelledby="slot-form">
          <h2 id="slot-form" className="type-h3">
            {editing ? "Edit slot" : "Add a slot"}
          </h2>
          <label className="flex flex-col gap-1 text-sm">
            Starts on
            <input type="date" className={field} value={draft.startsOn} onChange={(e) => setDraft({ ...draft, startsOn: e.target.value })} data-slot-start />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-sm">
              Days
              <input type="number" min={1} max={90} className={field} value={draft.days} onChange={(e) => setDraft({ ...draft, days: Number(e.target.value) })} />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Films at once
              <input type="number" min={1} max={20} className={field} value={draft.capacity} onChange={(e) => setDraft({ ...draft, capacity: Number(e.target.value) })} data-slot-capacity />
            </label>
          </div>
          <label className="flex flex-col gap-1 text-sm">
            Private note
            <input className={field} maxLength={300} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={draft.blocked} onChange={(e) => setDraft({ ...draft, blocked: e.target.checked })} /> Closed (not offered)
          </label>
          <div className="flex gap-2">
            <button type="button" className={primary} disabled={pending || !draft.startsOn} onClick={() => run(() => saveSlot(editing, draft), editing ? "Slot saved." : "Slot added.", () => (setDraft(blank), setEditing(null)))} data-slot-save>
              {editing ? "Save" : "Add slot"}
            </button>
            {editing ? (
              <button type="button" className={secondary} onClick={() => (setEditing(null), setDraft(blank))}>
                Cancel
              </button>
            ) : null}
          </div>
        </section>

        <section className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-card" aria-labelledby="booking-settings">
          <h2 id="booking-settings" className="type-h3">
            Booking settings
          </h2>
          <label className="flex flex-col gap-1 text-sm">
            Hold a slot for (hours) before it must be confirmed
            <input type="number" min={1} max={720} className={field} value={opts.reservationHours} onChange={(e) => setOpts({ ...opts, reservationHours: Number(e.target.value) })} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={opts.previewWatermark} onChange={(e) => setOpts({ ...opts, previewWatermark: e.target.checked })} /> Previews carry a watermark (a reminder for you when exporting them)
          </label>
          <p className="text-xs text-ink-muted">Deposit: {settings.depositPercent}% of the agreed total, after the preview is approved. Change it under Hire Me.</p>
          <button type="button" className={primary} disabled={pending} onClick={() => run(() => saveBookingSettings(opts), "Settings saved.")}>
            Save settings
          </button>
        </section>
        {message ? (
          <p role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "text-ink-secondary" : "text-danger"}`}>
            {message.text}
          </p>
        ) : null}
      </aside>
    </div>
  );
}
