/**
 * Validates a user-supplied redirect target (e.g. `?next=` after sign-in).
 * Only same-origin relative paths are allowed — blocks open redirects such
 * as `//evil.com`, `/\evil.com` or `https://evil.com`.
 */
export function getSafeRedirectPath(target: string | null | undefined, fallback = "/"): string {
  if (!target) return fallback;
  if (!target.startsWith("/") || target.startsWith("//") || target.startsWith("/\\")) {
    return fallback;
  }
  try {
    const url = new URL(target, "http://internal.invalid");
    if (url.origin !== "http://internal.invalid") return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
