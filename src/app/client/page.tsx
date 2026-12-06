import { Container } from "@/components/layout/container";

/** Placeholder only. Contains no data and no privileged functionality. */
export default function ClientPage() {
  return (
    <Container width="prose" className="flex min-h-dvh flex-col justify-center gap-4 py-section">
      <p className="type-label text-ink-muted">Client portal</p>
      <h1 className="type-h2">Not yet available</h1>
      <p className="type-body text-ink-secondary">
        This area is reserved and will be built, with authentication, in a later stage.
      </p>
    </Container>
  );
}
