"use client";

import Link from "next/link";
import { useEffect } from "react";
import { buttonClasses } from "@/components/ui/button-classes";

interface ErrorStateProps {
  error: unknown;
  retry: () => void;
  title?: string;
  homeHref?: string;
}

/**
 * Shared UI for route error boundaries. Never renders the error message in
 * production (Next replaces server error messages anyway); shows the digest
 * so support can correlate with server logs.
 */
export function ErrorState({
  error,
  retry,
  title = "Something went wrong",
  homeHref = "/",
}: ErrorStateProps) {
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : undefined;

  useEffect(() => {
    // Hook for an error-reporting service (later stage).
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="mx-auto flex min-h-[60vh] max-w-prose flex-col items-start justify-center gap-6 px-gutter py-section-sm">
      <p className="type-label text-danger">Error</p>
      <h1 className="type-h2">{title}</h1>
      <p className="type-body text-ink-secondary">
        An unexpected problem stopped this page from loading. You can try again, or return to
        the homepage.
      </p>
      {digest ? <p className="type-meta text-ink-muted">Reference: {digest}</p> : null}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => retry()} className={buttonClasses()}>
          Try again
        </button>
        <Link href={homeHref} className={buttonClasses({ variant: "secondary" })}>
          Go home
        </Link>
      </div>
    </div>
  );
}
