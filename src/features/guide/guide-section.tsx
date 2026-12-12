import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { Hem } from "@/features/home/visuals/hem";
import { Guide } from "./guide";

/** The guide: a turning drop of liquid metal on a black stage. */
export function GuideSection() {
  return (
    <Section id="guide" surface="stage" aria-labelledby="guide-title" className="z-1">
      <Hem id="hem-guide" />
      <Container>
        <Guide />
      </Container>
    </Section>
  );
}
