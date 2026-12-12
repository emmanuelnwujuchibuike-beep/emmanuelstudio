"use client";

import { useEffect, useState, useTransition } from "react";
import { formatMoney } from "@/features/products/pricing";
import type { CustomerView } from "../customer";
import { openRequest, respondToPreview } from "../customer-actions";
import { kindLabels } from "../fields";

const date = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** The customer's own page: reads ?ref= and #key=, and shows only what is theirs to see. */
export function TrackRequest() {
  const [ref, setRef] = useState("");
  const [key, setKey] = useState("");
  const [view, setView] = useState<CustomerView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function open(r: string, k: string) {
    setError(null);
    start(async () => {
      const res = await openRequest(r, k);
      if (res.ok) setView(res.data);
      else setError(res.error);
    });
  }

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const r = new URLSearchParams(window.location.search).get("ref") ?? "";
      const k = new URLSearchParams(window.location.hash.slice(1)).get("key") ?? "";
      setRef(r);
      setKey(k);
      if (r && k) open(r, k);
    });
    return () => cancelAnimationFrame(frame);
     
  }, []);

  if (view) return <RequestView view={view} reference={ref} accessKey={key} onChange={setView} />;

  return (
    <form
      className="inquiry-form max-w-xl"
      data-track-form
      onSubmit={(e) => {
        e.preventDefault();
        open(ref.trim().toUpperCase(), key.trim());
      }}
    >
      <div className="inquiry-field">
        <label htmlFor="ref">Reference</label>
        <input id="ref" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="EC-…" autoComplete="off" spellCheck={false} />
      </div>
      <div className="inquiry-field">
        <label htmlFor="key">Private key</label>
        <input id="key" value={key} onChange={(e) => setKey(e.target.value)} autoComplete="off" spellCheck={false} />
        <p className="type-body-sm text-ink-muted">Both are in the link you were given when you sent your request.</p>
      </div>
      {error ? (
        <p role="alert" className="inquiry-alert" data-track-error>
          {error}
        </p>
      ) : null}
      <div>
        <button type="submit" className="inquiry-next" disabled={pending} aria-busy={pending}>
          {pending ? "Opening…" : "Open my request"}
        </button>
      </div>
    </form>
  );
}

function RequestView({ view, reference, accessKey, onChange }: { view: CustomerView; reference: string; accessKey: string; onChange: (v: CustomerView) => void }) {
  const b = view.booking;
  const money = (n: number | null) => (n === null || !b?.currency ? "To be agreed" : formatMoney(n, b.currency));
  return (
    <div className="flex flex-col gap-8" data-track-view={view.reference}>
      <div className="track-card">
        <p className="type-label text-champagne">{kindLabels[view.kind]}</p>
        <h2 className="type-h2">
          <span data-track-status>{b ? b.label : view.status.label}</span>
        </h2>
        <p className="type-body text-ink-secondary">{b ? b.text : view.status.text}</p>
        {view.action ? (
          <p className="type-body font-medium" data-track-action>
            {view.action}
          </p>
        ) : null}
        <dl className="track-facts">
          <div>
            <dt>Reference</dt>
            <dd>{view.reference}</dd>
          </div>
          <div>
            <dt>Sent</dt>
            <dd>{date(view.submittedOn)}</dd>
          </div>
          {view.selection ? (
            <div>
              <dt>Chosen</dt>
              <dd>{view.selection}</dd>
            </div>
          ) : null}
          {b?.slot ? (
            <div>
              <dt>Production slot</dt>
              <dd>
                {date(b.slot.startsOn)} · {b.slot.days} days
              </dd>
            </div>
          ) : null}
          {b?.heldUntil ? (
            <div>
              <dt>Held until</dt>
              <dd>{when(b.heldUntil)}</dd>
            </div>
          ) : null}
        </dl>
      </div>

      {b?.preview ? <PreviewReview reference={reference} accessKey={accessKey} url={b.preview.url} name={b.preview.name} onChange={onChange} /> : null}

      {b && b.agreedTotal !== null ? (
        <div className="track-card" data-track-payment>
          <h3 className="type-h3">Price and payments</h3>
          <dl className="track-facts">
            <div>
              <dt>Agreed total</dt>
              <dd>{money(b.agreedTotal)}</dd>
            </div>
            {b.depositAmount !== null ? (
              <div>
                <dt>Deposit{b.depositPercent !== null ? ` (${b.depositPercent}%)` : ""}</dt>
                <dd>{money(b.depositAmount)}</dd>
              </div>
            ) : null}
            <div>
              <dt>Received and verified</dt>
              <dd>{money(b.paidVerified)}</dd>
            </div>
            <div>
              <dt>Remaining</dt>
              <dd data-track-balance>{money(b.balance)}</dd>
            </div>
            {b.revisionRounds !== null ? (
              <div>
                <dt>Rounds of changes</dt>
                <dd>{b.revisionRounds}</dd>
              </div>
            ) : null}
          </dl>
          {b.paymentTerms ? <p className="type-body-sm text-ink-secondary">{b.paymentTerms}</p> : null}
          <p className="type-body-sm text-ink-muted">Payment details are sent to you by email when a payment is due. Payments are confirmed by hand once received.</p>
        </div>
      ) : null}

      {b?.finals.length ? (
        <div className="track-card" data-track-finals>
          <h3 className="type-h3">Your files</h3>
          <ul className="flex flex-col gap-2">
            {b.finals.map((f) => (
              <li key={f.name}>
                <a href={f.url} className="text-ink underline decoration-line-strong underline-offset-4 hover:text-champagne" download>
                  {f.name}
                </a>
              </li>
            ))}
          </ul>
          <p className="type-body-sm text-ink-muted">Links last ten minutes; reload the page for fresh ones.</p>
        </div>
      ) : null}

      {view.updates.length ? (
        <div className="flex flex-col gap-4">
          <h3 className="type-h3">Updates</h3>
          <ol className="flex flex-col gap-3" data-track-updates>
            {view.updates.map((u, i) => (
              <li key={i} className="grid gap-1 border-t border-line pt-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                <span className="type-meta text-ink-muted">{when(u.at)}</span>
                <span className="type-body-sm whitespace-pre-line">{u.text}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {view.files.length ? (
        <p className="type-body-sm text-ink-secondary">
          Files you sent: {view.files.map((f) => f.name).join(", ")}.
        </p>
      ) : null}
    </div>
  );
}

function PreviewReview({ reference, accessKey, url, name, onChange }: { reference: string; accessKey: string; url: string; name: string; onChange: (v: CustomerView) => void }) {
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const answer = (decision: "approved" | "changes_requested" | "declined") =>
    start(async () => {
      const res = await respondToPreview(reference, accessKey, { decision, feedback });
      if (res.ok) onChange(res.data);
      else setError(res.error);
    });
  return (
    <div className="track-card" data-track-preview>
      <h3 className="type-h3">Your preview</h3>
      {/\.(mp4|mov|webm)$/i.test(name) ? (
         
        <video src={url} controls playsInline preload="metadata" className="w-full rounded-lg bg-black" />
      ) : (
        <a href={url} className="text-ink underline underline-offset-4">
          Open the preview ({name})
        </a>
      )}
      <div className="inquiry-field">
        <label htmlFor="feedback">
          Your notes <span className="inquiry-optional">needed if you ask for changes</span>
        </label>
        <textarea id="feedback" rows={4} maxLength={3000} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
      </div>
      {error ? (
        <p role="alert" className="inquiry-alert">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <button type="button" className="inquiry-next" disabled={pending} onClick={() => answer("approved")} data-preview-approve>
          Approve the preview
        </button>
        <button type="button" className="inquiry-back" disabled={pending} onClick={() => answer("changes_requested")} data-preview-changes>
          Ask for changes
        </button>
        <button type="button" className="inquiry-back" disabled={pending} onClick={() => answer("declined")} data-preview-decline>
          Decline
        </button>
      </div>
      <p className="type-body-sm text-ink-muted">Approving leads to a deposit request. Declining ends the booking with nothing owed.</p>
    </div>
  );
}
