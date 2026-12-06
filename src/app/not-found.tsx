import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-dvh w-full max-w-prose flex-col items-start justify-center gap-6 px-gutter"
    >
      <p className="type-meta text-champagne">404</p>
      <h1 className="type-h1">
        This page <span className="type-editorial">doesn’t</span> exist.
      </h1>
      <p className="type-body-lg text-ink-secondary">
        The link may be broken, or the page may have moved.
      </p>
      <ButtonLink href="/">Return home</ButtonLink>
    </main>
  );
}
