"use client";

import { useActionState, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { startTwoStepSetup, verifyTwoStep, type TwoStepSetup, type TwoStepState } from "../actions";

const initialState: TwoStepState = { error: null };

/** The 6-digit code field, shared by setup and sign-in. */
function CodeForm({ next, label }: { next: string; label: string }) {
  const [state, formAction, pending] = useActionState(verifyTwoStep, initialState);
  return (
    <form action={formAction} className="flex flex-col gap-5" data-two-step-code>
      <input type="hidden" name="next" value={next} />
      <Field label="6-digit code">
        {(a11y) => (
          <Input
            name="code"
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]{6,7}"
            maxLength={7}
            autoFocus
            {...a11y}
          />
        )}
      </Field>
      {state.error ? (
        <p role="alert" className="type-body-sm rounded-md border border-danger/40 bg-danger/10 px-4 py-3 text-danger">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" loading={pending}>
        {label}
      </Button>
    </form>
  );
}

/** Second step for an admin who already has an authenticator. */
export function TwoStepCode({ next }: { next: string }) {
  return (
    <div className="flex flex-col gap-5">
      <p className="type-body-sm text-ink-secondary">Open your authenticator app and enter the current code for Emmanuel Chris admin.</p>
      <CodeForm next={next} label="Continue" />
    </div>
  );
}

/** First time: show a QR code once, then confirm it with a code. */
export function TwoStepSetupFlow({ next }: { next: string }) {
  const [setup, setSetup] = useState<TwoStepSetup | null>(null);
  const [pending, startTransition] = useTransition();

  if (!setup?.ok) {
    return (
      <div className="flex flex-col gap-5" data-two-step-setup>
        <p className="type-body-sm text-ink-secondary">
          Administration now asks for a code from an authenticator app (Google Authenticator, Microsoft Authenticator,
          1Password, Authy…) after your password. Set it up once on your phone.
        </p>
        {setup && !setup.ok ? (
          <p role="alert" className="type-body-sm rounded-md border border-danger/40 bg-danger/10 px-4 py-3 text-danger">
            {setup.error}
          </p>
        ) : null}
        <Button type="button" loading={pending} onClick={() => startTransition(async () => setSetup(await startTwoStepSetup()))}>
          Set up the authenticator
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6" data-two-step-setup>
      <ol className="type-body-sm flex list-decimal flex-col gap-2 pl-5 text-ink-secondary">
        <li>In your authenticator app, add an account and scan this code.</li>
        <li>Enter the 6-digit code the app shows to finish.</li>
      </ol>
      {/* eslint-disable-next-line @next/next/no-img-element -- a one-off data: URL from Supabase, nothing to optimise */}
      <img src={setup.qr} alt="QR code for your authenticator app" width={200} height={200} className="self-center rounded-md bg-white p-3" />
      <details className="type-body-sm text-ink-secondary">
        <summary className="cursor-pointer">Can’t scan it? Enter this key instead</summary>
        <code className="mt-2 block break-all rounded-md bg-surface-raised px-3 py-2 font-mono text-ink select-all">{setup.secret}</code>
      </details>
      <CodeForm next={next} label="Finish setup" />
    </div>
  );
}
