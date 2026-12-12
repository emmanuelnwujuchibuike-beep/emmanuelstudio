/**
 * Validation built from the field lists (fields.ts). The form uses it for
 * inline messages; the server runs it again on everything it receives.
 * Plain code, no library: it ships to the browser with the form, so it stays
 * small. The server parses the rest of a submission with zod (actions.ts).
 */
import { fieldsOf, visible, type Field, type InquiryKind } from "./fields";

const message = (f: Field) => `Please fill in “${f.label.toLowerCase()}”.`;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

type Checked = { ok: true; value: unknown } | { ok: false; error: string };

function checkOne(f: Field, raw: unknown): Checked {
  const max = f.max ?? 500;
  if (f.type === "checkboxes") {
    if (!Array.isArray(raw) || !raw.every((v) => typeof v === "string" && f.options!.includes(v))) return { ok: false, error: message(f) };
    return { ok: true, value: [...new Set(raw)] };
  }
  if (f.type === "number") {
    const n = typeof raw === "number" ? raw : Number(String(raw).trim());
    if (!Number.isFinite(n)) return { ok: false, error: "Please enter a number." };
    if (!Number.isInteger(n)) return { ok: false, error: "Whole numbers only." };
    if (n < 1) return { ok: false, error: "At least 1." };
    if (n > max) return { ok: false, error: `At most ${max}.` };
    return { ok: true, value: n };
  }
  if (typeof raw !== "string") return { ok: false, error: message(f) };
  const v = raw.trim();
  switch (f.type) {
    case "email":
      return v.length <= 254 && EMAIL.test(v) ? { ok: true, value: v } : { ok: false, error: "That email address doesn’t look right." };
    case "url": {
      const full = /^https?:\/\//i.test(v) ? v : `https://${v}`;
      try {
        const u = new URL(full);
        return full.length <= max && /^https?:$/.test(u.protocol) && u.hostname.includes(".") ? { ok: true, value: full } : { ok: false, error: "That address doesn’t look right." };
      } catch {
        return { ok: false, error: "That address doesn’t look right." };
      }
    }
    case "date":
      return DATE.test(v) && !Number.isNaN(Date.parse(v)) ? { ok: true, value: v } : { ok: false, error: "Please choose a date." };
    case "select":
    case "radio":
      return f.options!.includes(v) ? { ok: true, value: v } : { ok: false, error: message(f) };
    default:
      return v.length <= max ? { ok: true, value: v } : { ok: false, error: `Please keep this under ${max} characters.` };
  }
}

const blank = (v: unknown) => v === undefined || v === null || (typeof v === "string" && v.trim() === "") || (Array.isArray(v) && v.length === 0);

/** Checks one kind's answers. Hidden questions are dropped, not stored. */
export function checkAnswers(kind: InquiryKind, input: Record<string, unknown>) {
  const errors: Record<string, string[]> = {};
  const answers: Record<string, unknown> = {};
  for (const f of fieldsOf(kind)) {
    if (!visible(f, input)) continue;
    const raw = input[f.name];
    if (blank(raw)) {
      if (f.required) errors[f.name] = [message(f)];
      continue;
    }
    const checked = checkOne(f, raw);
    if (checked.ok) answers[f.name] = checked.value;
    else errors[f.name] = [checked.error];
  }
  return { answers, errors, ok: Object.keys(errors).length === 0 };
}

/** What the form sends beside the answers (checked on the server in actions.ts). */
export interface Envelope {
  kind: InquiryKind;
  idempotencyKey: string;
  /** Spam traps: a field people never see, and the time the form was open. */
  website?: string;
  openedAt: number;
  answers: Record<string, unknown>;
  offering?: string;
  options?: string[];
  offeringAnswers?: Record<string, string>;
  hirePackage?: string;
  engagement?: string;
  slot?: string;
  budgetMin?: string;
  budgetMax?: string;
  currency?: string;
}

/** Budget guidance: optional, but complete and in order when given. */
export function checkBudget(min: string, max: string, currency: string) {
  const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(/,/g, "")));
  const lo = num(min);
  const hi = num(max);
  const cur = currency.trim().toUpperCase();
  if (lo === null && hi === null) return { ok: true as const, value: { min: null, max: null, currency: null } };
  if ([lo, hi].some((v) => v !== null && (!Number.isFinite(v) || v < 0 || v > 1e10))) return { ok: false as const, error: "Please enter amounts as numbers." };
  if (!/^[A-Z]{3}$/.test(cur)) return { ok: false as const, error: "Please choose the currency for your budget." };
  if (lo !== null && hi !== null && hi < lo) return { ok: false as const, error: "The upper figure should be at least the lower one." };
  return { ok: true as const, value: { min: lo, max: hi, currency: cur } };
}
