/*
 * The public site no longer shows or links to Frenzsave (owner, 2026-12-23). The projects and wording saved in the
 * admin still name it, so every public read passes through here first: links, projects and pictures that lead to it are
 * left out, and a sentence that names it keeps its meaning without the name. The admin still sees what was saved.
 */

/** A web address or email that leads there, its project, or one of its pictures and films. */
const LEADS = /^(https?:\/\/\S*frenz-?save\S*|\S+@\S*frenzsave\S*|(builtin:|storage:|\/)\S*frenzsave\S*|(www\.)?frenzsave\.com\S*|frenzsave(-[a-z0-9-]+)?)$/i;
/** An object is nothing without these: a link without its address, a picture without its file. */
const ESSENTIAL = new Set(["url", "href", "src", "slug", "media_key", "path", "video_path"]);

const GONE = Symbol("removed");

const words: [RegExp, string][] = [
  [/\ba week on frenzsave\b/gi, "a week of promotion"],
  [/\bof frenzsave promotion\b/gi, "of promotion"],
  [/\bthe frenzsave audience\b/gi, "our platform’s audience"],
  [/\bfrenzsave owner\b/gi, "The platform’s owner"],
  [/\bfrenzsave ad slot/gi, "ad slot"],
  [/\b(?:www\.)?frenzsave\.com\b/gi, "our own platform"],
  [/\bfrenzsave[’']s\b/gi, "our platform’s"],
  [/\bfrenz ?save\b/gi, "our own platform"],
];

export const withoutName = (text: string): string => words.reduce((t, [from, to]) => t.replace(from, to), text);

function clean(value: unknown, depth = 0): unknown {
  if (typeof value === "string") return LEADS.test(value.trim()) ? GONE : withoutName(value);
  if (Array.isArray(value)) return value.map((v) => clean(v, depth)).filter((v) => v !== GONE);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(value)) {
      const c = clean(v, depth + 1);
      if (c === GONE && ESSENTIAL.has(key)) return GONE;
      if (c !== GONE) out[key] = c;
      // a column stays, empty; inside saved content the entry goes, so the built-in one shows instead
      else if (depth === 0) out[key] = null;
    }
    return out;
  }
  return value;
}

export function publicContent<T>(value: T): T | null {
  const c = clean(value);
  return c === GONE ? null : (c as T);
}
