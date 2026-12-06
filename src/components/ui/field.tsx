import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface FieldControlProps {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
  "aria-required"?: true;
}

interface FieldProps {
  label: string;
  /** Render the control with the accessibility props spread onto it. */
  children: (control: FieldControlProps) => ReactNode;
  hint?: string;
  error?: string;
  required?: boolean;
  id?: string;
  className?: string;
  /** Right-aligned content on the label row, e.g. a character counter. */
  aside?: ReactNode;
}

/**
 * Label + control + hint + error, wired together for assistive tech.
 *
 *   <Field label="Email" error={errors.email?.message}>
 *     {(a11y) => <Input type="email" {...a11y} {...register("email")} />}
 *   </Field>
 */
export function Field({ label, children, hint, error, required, id, className, aside }: FieldProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={controlId} className="type-body-sm font-medium text-ink">
          {label}
          {required ? (
            <span aria-hidden className="ml-1 text-champagne">
              *
            </span>
          ) : null}
        </label>
        {aside}
      </div>
      {children({
        id: controlId,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
        "aria-required": required ? true : undefined,
      })}
      {hint ? (
        <p id={hintId} className="type-body-sm text-ink-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="type-body-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
