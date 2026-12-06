/** Standard Server Action result. Never leaks raw database errors. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> };

export const notAuthorised = { ok: false, error: "You are not authorised to do this." } as const;
