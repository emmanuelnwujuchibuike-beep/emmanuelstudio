import "@/styles/inquiry.css";
import type { Metadata } from "next";
import { Container } from "@/components/layout/container";
import { PageHero } from "@/components/layout/page-hero";
import { Section } from "@/components/layout/section";
import { buildPageMetadata, getBrand } from "@/features/branding/server";
import { TrackRequest } from "@/features/inquiries/components/track-request";

const page = { title: "Your request", description: "Follow a request you sent: where it stands and what comes next.", path: "/track" };

export async function generateMetadata(): Promise<Metadata> {
  // Private by nature: never indexed, and the key never leaves the address bar's fragment.
  return { ...buildPageMetadata(await getBrand(), page), robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export default function Page() {
  return (
    <>
      <PageHero
        art="start"
        eyebrow="Your request"
        title={
          <>
            Where things <span className="type-editorial">stand</span>
          </>
        }
        lead="Open your request with the private link you were given. Only you and I can see it."
      />
      <Section aria-label="Your request" className="z-1 bg-canvas">
        <Container className="max-w-4xl">
          <TrackRequest />
        </Container>
      </Section>
    </>
  );
}
