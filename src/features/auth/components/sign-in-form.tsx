"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { signInAdmin, type SignInState } from "../actions";

const initialState: SignInState = { error: null, email: "" };

/**
 * Progressive-enhancement sign-in: the form posts straight to the Server
 * Action, so it works before hydration and never falls back to a GET that
 * would put credentials in the URL. Validation is native + server-side.
 */
export function SignInForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState(signInAdmin, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Email">
        {(a11y) => (
          <Input
            type="email"
            name="email"
            required
            autoComplete="username"
            defaultValue={state.email}
            {...a11y}
          />
        )}
      </Field>
      <Field label="Password">
        {(a11y) => <Input type="password" name="password" required autoComplete="current-password" {...a11y} />}
      </Field>
      {state.error ? (
        <p role="alert" className="type-body-sm rounded-md border border-danger/40 bg-danger/10 px-4 py-3 text-danger">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" loading={pending} className="mt-1">
        Sign in
      </Button>
    </form>
  );
}
