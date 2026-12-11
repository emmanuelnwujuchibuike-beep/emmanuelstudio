import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { Hem } from "@/features/home/visuals/hem";
import { Guide } from "./guide";

/** Below the hero: the orb, on warm carton (or near-black in dark mode). */
export function GuideSection() {
  return (
    <Section id="guide" surface="carton" aria-labelledby="guide-title" className="z-1">
      <Hem id="hem-guide" />
      <Container>
        <Guide />
      </Container>
    </Section>
  );
}
