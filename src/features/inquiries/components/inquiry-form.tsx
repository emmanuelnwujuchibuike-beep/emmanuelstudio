"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { putFile } from "@/lib/supabase/upload";
import { visible, uploadRules, type Field, type InquiryKind, type Step } from "../fields";
import { checkAnswers, checkBudget } from "../schema";
import { finishUpload, listOpenSlots, startUpload, submitInquiry, type OpenSlot, type Submitted } from "../actions";

export interface OfferingChoice {
  slug: string;
  name: string;
  price: string;
  /** Included parts are covered by the price; optional parts are chosen. */
  included: string[];
  optional: { id: string; name: string; price: string }[];
  /** Extra questions this offering asks (Part 07 enquiry fields). */
  questions: { name: string; label: string }[];
}

export interface PackageChoice {
  slug: string;
  title: string;
  budget: string;
  engagement: string;
}

interface Props {
  kind: InquiryKind;
  steps: readonly Step[];
  offerings?: OfferingChoice[];
  packages?: PackageChoice[];
  engagements?: { id: string; label: string }[];
  submitLabel: string;
}

type Answers = Record<string, string | string[]>;
const CURRENCIES = ["USD", "GBP", "EUR", "NGN", "CAD", "AUD"];

export function InquiryForm({ kind, steps, offerings = [], packages = [], engagements = [], submitLabel }: Props) {
  const draftKey = `inquiry-draft:${kind}`;
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [offering, setOffering] = useState("");
  const [options, setOptions] = useState<string[]>([]);
  const [offeringAnswers, setOfferingAnswers] = useState<Record<string, string>>({});
  const [pkg, setPkg] = useState("");
  const [engagement, setEngagement] = useState("");
  const [slot, setSlot] = useState("");
  const [slots, setSlots] = useState<OpenSlot[] | null>(null);
  const [budget, setBudget] = useState({ min: "", max: "", currency: "" });
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState<Submitted | null>(null);
  const [uploads, setUploads] = useState<{ name: string; progress: number; done?: boolean; error?: string }[]>([]);
  const [pending, start] = useTransition();
  const opened = useRef(0);
  const idempotency = useRef("");
  const trap = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // A fresh one-time id and start time per visit; a saved draft comes back after a reload.
  useEffect(() => {
    opened.current = Date.now();
    idempotency.current = crypto.randomUUID();
    const frame = requestAnimationFrame(() => {
      try {
        const saved = JSON.parse(sessionStorage.getItem(draftKey) ?? "null");
        if (saved?.answers) setAnswers(saved.answers);
        if (saved?.budget) setBudget(saved.budget);
        if (saved?.offeringAnswers) setOfferingAnswers(saved.offeringAnswers);
      } catch {}
    });
    return () => cancelAnimationFrame(frame);
  }, [draftKey]);
  // A link can choose for the visitor: ?offering=…&options=… (products) or ?package=… (Hire Me),
  // and on /hire a package's button picks it up from the click itself.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const q = new URLSearchParams(window.location.search);
      const o = offerings.find((x) => x.slug === q.get("offering"));
      if (o) {
        setOffering(o.slug);
        const ids = new Set(o.optional.map((x) => x.id));
        setOptions((q.get("options") ?? "").split(",").filter((id) => ids.has(id)));
      }
      const p = q.get("package");
      if (p && packages.some((x) => x.slug === p)) setPkg(p);
    });
    const onClick = (event: MouseEvent) => {
      const slug = (event.target as Element | null)?.closest?.("[data-request]")?.getAttribute("data-request");
      if (slug && packages.some((x) => x.slug === slug)) setPkg(slug);
    };
    window.addEventListener("click", onClick, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("click", onClick, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, []);
  useEffect(() => {
    if (!done) sessionStorage.setItem(draftKey, JSON.stringify({ answers, budget, offeringAnswers }));
  }, [answers, budget, offeringAnswers, done, draftKey]);

  const current = steps[step]!;
  const chosen = offerings.find((o) => o.slug === offering);
  const hasSpecial = (s: Step, part: NonNullable<Step["special"]>[number]) => s.special?.includes(part) ?? false;

  useEffect(() => {
    if (hasSpecial(current, "slot") && slots === null) listOpenSlots().then(setSlots, () => setSlots([]));
  }, [current, slots]);

  const set = (name: string, value: string | string[]) => {
    setAnswers((a) => ({ ...a, [name]: value }));
    setErrors((e) => ({ ...e, [name]: [] }));
  };

  /** Checks only the questions on this step, the way the server will. */
  function checkStep(s: Step): boolean {
    const own = new Set(s.fields.map((f) => f.name));
    const { errors: all } = checkAnswers(kind, answers);
    const found: Record<string, string[]> = Object.fromEntries(Object.entries(all).filter(([k]) => own.has(k)));
    if (hasSpecial(s, "budget")) {
      const b = checkBudget(budget.min, budget.max, budget.currency);
      if (!b.ok) found.budget = [b.error];
    }
    if (hasSpecial(s, "package") && !pkg && !engagement) found.engagement = ["Please choose a package or an arrangement."];
    setErrors(found);
    return Object.keys(found).length === 0;
  }

  function go(to: number) {
    if (to > step && !checkStep(current)) return;
    setStep(to);
    requestAnimationFrame(() => heading.current?.focus());
  }

  function submit() {
    for (let i = 0; i < steps.length; i++) {
      if (!checkStep(steps[i]!)) {
        setStep(i);
        return;
      }
    }
    setFormError(null);
    start(async () => {
      try {
        const res = await submitInquiry({
          kind,
          idempotencyKey: idempotency.current,
          website: trap.current?.value ?? "",
          openedAt: opened.current,
          answers,
          offering,
          options,
          offeringAnswers,
          hirePackage: pkg,
          engagement,
          slot,
          budgetMin: budget.min,
          budgetMax: budget.max,
          currency: budget.currency,
        });
        if (!res.ok) {
          setFormError(res.error);
          if (res.fieldErrors) {
            setErrors(res.fieldErrors as Record<string, string[]>);
            const first = steps.findIndex((s) => s.fields.some((f) => res.fieldErrors?.[f.name]?.length) || (res.fieldErrors?.budget && hasSpecial(s, "budget")));
            if (first >= 0) setStep(first);
          }
          return;
        }
        sessionStorage.removeItem(draftKey);
        setDone(res.data);
        requestAnimationFrame(() => heading.current?.focus());
        if (files.length) await sendFiles(res.data);
      } catch {
        setFormError("The connection dropped before your request was confirmed. Your answers are still here: please send again. It won’t be stored twice.");
      }
    });
  }

  async function sendFiles(sub: Submitted) {
    setUploads(files.map((f) => ({ name: f.name, progress: 0 })));
    for (const [i, file] of files.entries()) {
      const update = (u: Partial<{ progress: number; done: boolean; error: string }>) => setUploads((all) => all.map((x, j) => (j === i ? { ...x, ...u } : x)));
      const ticket = await startUpload(sub.reference, sub.key, { name: file.name, size: file.size, type: file.type });
      if (!ticket.ok) {
        update({ error: ticket.error });
        continue;
      }
      try {
        await putFile(ticket.data.url, file, (p) => update({ progress: p }));
        const saved = await finishUpload(sub.reference, sub.key, ticket.data.path, file.name);
        update(saved.ok ? { done: true } : { error: saved.error });
      } catch {
        update({ error: "The upload failed. You can send it from your request page." });
      }
    }
  }

  if (done) return <Success done={done} uploads={uploads} heading={heading} />;

  return (
    <form
      className="inquiry-form"
      data-inquiry-form={kind}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (step < steps.length - 1) go(step + 1);
        else submit();
      }}
    >
      <ol className="inquiry-progress" aria-label="Steps">
        {steps.map((s, i) => (
          <li key={s.id} aria-current={i === step ? "step" : undefined} data-done={i < step || undefined}>
            <button type="button" onClick={() => go(i)} disabled={i > step}>
              <span className="inquiry-progress-index">{String(i + 1).padStart(2, "0")}</span>
              <span className="inquiry-progress-title">{s.title}</span>
            </button>
          </li>
        ))}
      </ol>

      <fieldset className="inquiry-step" key={current.id}>
        <legend>
          <h3 ref={heading} tabIndex={-1} className="type-h3">
            {current.title}
          </h3>
          <span className="type-meta text-ink-muted">
            Step {step + 1} of {steps.length} · <span aria-hidden>*</span> required
          </span>
        </legend>

        {hasSpecial(current, "offering") && offerings.length ? (
          <div className="inquiry-field">
            <label htmlFor={`${kind}-offering`}>Offering or package</label>
            <select id={`${kind}-offering`} value={offering} onChange={(e) => (setOffering(e.target.value), setOptions([]))}>
              <option value="">Not sure yet / a custom project</option>
              {offerings.map((o) => (
                <option key={o.slug} value={o.slug}>{`${o.name} · ${o.price}`}</option>
              ))}
            </select>
            {chosen ? (
              <div className="inquiry-offering" data-offering-summary>
                <p className="type-body-sm">
                  <strong>{chosen.price}</strong>
                </p>
                {chosen.included.length ? (
                  <p className="type-body-sm text-ink-secondary">Included in that price: {chosen.included.join(", ")}.</p>
                ) : null}
                {chosen.optional.length ? (
                  <fieldset className="inquiry-choices">
                    <legend className="type-body-sm">Add to it</legend>
                    {chosen.optional.map((o) => (
                      <label key={o.id} className="inquiry-check">
                        <input type="checkbox" value={o.id} checked={options.includes(o.id)} onChange={(e) => setOptions((all) => (e.target.checked ? [...all, o.id] : all.filter((x) => x !== o.id)))} />
                        <span>
                          {o.name} <span className="text-ink-muted">{o.price}</span>
                        </span>
                      </label>
                    ))}
                  </fieldset>
                ) : null}
              </div>
            ) : null}
            {errors.offering?.[0] ? <p className="inquiry-error">{errors.offering[0]}</p> : null}
          </div>
        ) : null}

        {hasSpecial(current, "offeringFields") && chosen?.questions.length
          ? chosen.questions.map((q) => (
              <div key={q.name} className="inquiry-field">
                <label htmlFor={`${kind}-oq-${q.name}`}>
                  {q.label} <span className="inquiry-optional">optional</span>
                </label>
                <textarea id={`${kind}-oq-${q.name}`} rows={3} maxLength={2000} value={offeringAnswers[q.name] ?? ""} onChange={(e) => setOfferingAnswers((a) => ({ ...a, [q.name]: e.target.value }))} />
              </div>
            ))
          : null}

        {hasSpecial(current, "package") ? (
          <div className="inquiry-field">
            <label htmlFor={`${kind}-package`}>Package</label>
            <select id={`${kind}-package`} value={pkg} onChange={(e) => setPkg(e.target.value)}>
              <option value="">A custom engagement</option>
              {packages.map((p) => (
                <option key={p.slug} value={p.slug}>{p.budget ? `${p.title} · ${p.budget}` : p.title}</option>
              ))}
            </select>
            {!pkg ? (
              <>
                <label htmlFor={`${kind}-engagement`}>
                  Arrangement <span aria-hidden>*</span>
                </label>
                <select id={`${kind}-engagement`} value={engagement} onChange={(e) => (setEngagement(e.target.value), setErrors((x) => ({ ...x, engagement: [] })))} aria-invalid={!!errors.engagement?.length}>
                  <option value="">Choose…</option>
                  {engagements.map((t) => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
              </>
            ) : null}
            {errors.engagement?.[0] ? <p className="inquiry-error">{errors.engagement[0]}</p> : null}
          </div>
        ) : null}

        {current.fields.filter((f) => visible(f, answers)).map((f) => (
          <FieldInput key={f.name} idPrefix={kind} field={f} value={answers[f.name]} error={errors[f.name]?.[0]} onChange={(v) => set(f.name, v)} />
        ))}

        {hasSpecial(current, "slot") ? (
          <div className="inquiry-field" data-slot-picker>
            <span className="inquiry-label">Production slot</span>
            {slots === null ? (
              <p className="type-body-sm text-ink-muted">Looking for open slots…</p>
            ) : slots.length ? (
              <div className="inquiry-slots" role="radiogroup" aria-label="Production slot">
                {slots.map((s) => (
                  <label key={s.id} className="inquiry-slot" data-slot={s.id}>
                    <input type="radio" name="slot" value={s.id} checked={slot === s.id} onChange={() => setSlot(s.id)} />
                    <span>
                      <strong>{new Date(`${s.startsOn}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</strong>
                      <span className="text-ink-muted">
                        {" "}· {s.days} days · {s.placesLeft} {s.placesLeft === 1 ? "place" : "places"} left
                      </span>
                    </span>
                  </label>
                ))}
                <label className="inquiry-slot">
                  <input type="radio" name="slot" value="" checked={slot === ""} onChange={() => setSlot("")} />
                  <span>None of these: offer me a slot</span>
                </label>
              </div>
            ) : (
              <p className="type-body-sm text-ink-secondary">No slots are open right now. Send your brief and a slot will be offered to you.</p>
            )}
            <p className="type-body-sm text-ink-muted">A slot is only yours once it is held for you after you send. Nothing is paid now: a deposit comes only after you approve a preview.</p>
          </div>
        ) : null}

        {hasSpecial(current, "budget") ? (
          <div className="inquiry-field">
            <span className="inquiry-label">
              Budget guidance <span className="inquiry-optional">optional</span>
            </span>
            <div className="inquiry-budget">
              <input aria-label="From" inputMode="decimal" placeholder="From" value={budget.min} onChange={(e) => setBudget((b) => ({ ...b, min: e.target.value }))} />
              <input aria-label="Up to" inputMode="decimal" placeholder="Up to" value={budget.max} onChange={(e) => setBudget((b) => ({ ...b, max: e.target.value }))} />
              <select aria-label="Currency" value={budget.currency} onChange={(e) => setBudget((b) => ({ ...b, currency: e.target.value }))}>
                <option value="">Currency</option>
                {CURRENCIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            {errors.budget?.[0] ? <p className="inquiry-error">{errors.budget[0]}</p> : <p className="type-body-sm text-ink-muted">Amounts stay in the currency you choose; nothing is converted.</p>}
          </div>
        ) : null}

        {hasSpecial(current, "files") ? (
          <div className="inquiry-field">
            <label htmlFor={`${kind}-files`}>
              Files <span className="inquiry-optional">optional</span>
            </label>
            <input
              id={`${kind}-files`}
              type="file"
              multiple
              accept={Object.values(uploadRules.types).flat().map((e) => `.${e}`).join(",")}
              onChange={(e) => {
                const picked = [...(e.target.files ?? [])];
                const bad = picked.find((f) => !uploadRules.types[f.type] || f.size > uploadRules.maxBytes);
                setErrors((x) => ({ ...x, files: bad ? [`“${bad.name}” can’t be sent: PNG, JPEG, WebP, PDF, text, MP4 or MOV, up to 15 MB each.`] : [] }));
                setFiles(picked.filter((f) => uploadRules.types[f.type] && f.size <= uploadRules.maxBytes).slice(0, uploadRules.maxFiles));
              }}
            />
            {errors.files?.[0] ? <p className="inquiry-error">{errors.files[0]}</p> : <p className="type-body-sm text-ink-muted">Up to {uploadRules.maxFiles} files, 15 MB each. They’re sent privately once your request is saved.</p>}
          </div>
        ) : null}
      </fieldset>

      {/* People never see this; forms filled by bots usually do. */}
      <div aria-hidden className="inquiry-trap">
        <label>
          Website <input ref={trap} name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {formError ? (
        <p role="alert" className="inquiry-alert" data-form-error>
          {formError}
        </p>
      ) : null}

      <div className="inquiry-nav">
        {step > 0 ? (
          <button type="button" className="inquiry-back" onClick={() => go(step - 1)}>
            Back
          </button>
        ) : (
          <span />
        )}
        <button type="submit" className="inquiry-next" disabled={pending} aria-busy={pending} data-inquiry-submit={step === steps.length - 1 || undefined}>
          {step < steps.length - 1 ? "Continue" : pending ? "Sending…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

function FieldInput({ idPrefix, field: f, value, error, onChange }: { idPrefix: string; field: Field; value: string | string[] | undefined; error?: string; onChange: (v: string | string[]) => void }) {
  const id = `${idPrefix}-${f.name}`;
  const describedBy = [f.hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
  const label = (
    <>
      {f.label} {f.required ? <span aria-hidden>*</span> : <span className="inquiry-optional">optional</span>}
    </>
  );
  const common = { id, name: f.name, "aria-invalid": !!error, "aria-describedby": describedBy, required: f.required };
  const text = typeof value === "string" ? value : "";
  let control;
  if (f.type === "textarea") control = <textarea {...common} rows={4} maxLength={f.max} value={text} onChange={(e) => onChange(e.target.value)} />;
  else if (f.type === "select")
    control = (
      <select {...common} value={text} onChange={(e) => onChange(e.target.value)}>
        <option value="">Choose…</option>
        {f.options!.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    );
  else if (f.type === "radio" || f.type === "checkboxes") {
    const list = Array.isArray(value) ? value : [];
    return (
      <fieldset className="inquiry-field inquiry-choices" aria-describedby={describedBy} aria-invalid={!!error}>
        <legend className="inquiry-label">{label}</legend>
        {f.options!.map((o) => (
          <label key={o} className="inquiry-check">
            <input
              type={f.type === "radio" ? "radio" : "checkbox"}
              name={f.name}
              checked={f.type === "radio" ? text === o : list.includes(o)}
              onChange={(e) => onChange(f.type === "radio" ? o : e.target.checked ? [...list, o] : list.filter((x) => x !== o))}
            />
            <span>{o}</span>
          </label>
        ))}
        {f.hint ? <p id={`${id}-hint`} className="type-body-sm text-ink-muted">{f.hint}</p> : null}
        {error ? <p id={`${id}-error`} className="inquiry-error">{error}</p> : null}
      </fieldset>
    );
  } else
    control = (
      <input
        {...common}
        type={f.type}
        maxLength={f.type === "number" ? undefined : f.max}
        max={f.type === "number" ? f.max : undefined}
        min={f.type === "number" ? 1 : undefined}
        placeholder={f.placeholder}
        autoComplete={{ email: "email", tel: "tel", text: f.name === "name" ? "name" : f.name === "organisation" ? "organization" : undefined }[f.type as string]}
        value={text}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  return (
    <div className="inquiry-field">
      <label htmlFor={id}>{label}</label>
      {control}
      {f.hint ? <p id={`${id}-hint`} className="type-body-sm text-ink-muted">{f.hint}</p> : null}
      {error ? <p id={`${id}-error`} className="inquiry-error">{error}</p> : null}
    </div>
  );
}

function Success({ done, uploads, heading }: { done: Submitted; uploads: { name: string; progress: number; done?: boolean; error?: string }[]; heading: React.RefObject<HTMLHeadingElement | null> }) {
  const link = useMemo(() => (typeof window === "undefined" ? "" : `${window.location.origin}/track?ref=${done.reference}#key=${done.key}`), [done]);
  const [copied, setCopied] = useState(false);
  return (
    <div className="inquiry-success" data-inquiry-success={done.reference} role="status">
      <p className="type-label text-champagne">Saved</p>
      <h3 ref={heading} tabIndex={-1} className="type-h2">
        Your reference is <span data-reference>{done.reference}</span>
      </h3>
      <p className="type-body-lg text-ink-secondary">
        Your request is stored. Sending it doesn’t commit you to anything, and nothing has been charged.
        {done.kind === "video" ? (done.slotHeld ? " Your slot is held for you while I confirm it." : " A production slot will be offered to you.") : null}
      </p>
      <div className="inquiry-link">
        <p className="type-body-sm text-ink-secondary">
          Follow your request at this private link. {done.emailed ? "It’s also in your email." : "Keep it safe: email confirmations aren’t switched on yet."}
        </p>
        <code data-track-link>{link}</code>
        <div className="flex flex-wrap gap-3">
          <a className="inquiry-next" href={link} data-track-open>
            Open my request
          </a>
          <button
            type="button"
            className="inquiry-back"
            onClick={() => navigator.clipboard.writeText(link).then(() => setCopied(true), () => undefined)}
          >
            {copied ? "Copied" : "Copy the link"}
          </button>
        </div>
      </div>
      {uploads.length ? (
        <ul className="inquiry-uploads" aria-label="Files">
          {uploads.map((u) => (
            <li key={u.name} data-upload-state={u.error ? "error" : u.done ? "done" : "sending"}>
              <span>{u.name}</span>
              {u.error ? <span className="inquiry-error">{u.error}</span> : <progress max={1} value={u.progress} aria-label={`${u.name} upload`} />}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
