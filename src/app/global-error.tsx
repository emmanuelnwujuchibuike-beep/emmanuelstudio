"use client";

import "./globals.css";

/**
 * Last-resort boundary for errors in the root layout. Replaces the whole
 * document, so it must render <html>/<body> itself and cannot rely on the
 * root layout's fonts (system fonts are used instead).
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh items-center justify-center bg-canvas p-8 text-ink">
        <title>Something went wrong</title>
        <div role="alert" className="flex max-w-md flex-col items-start gap-5">
          <p className="type-label text-danger">Error</p>
          <h1 className="text-3xl font-medium tracking-tight">Something went wrong</h1>
          <p className="text-ink-secondary">
            The site failed to load. Please try again in a moment.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            className="rounded-full bg-action px-6 py-3 font-medium text-action-ink"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
