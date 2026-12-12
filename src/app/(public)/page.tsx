import type { Metadata } from "next";
import { Fragment, type ComponentType } from "react";
import { GuideSection } from "@/features/guide/guide-section";
import { getHomepage } from "@/features/home/content/queries";
import type { HomeSectionId } from "@/features/home/content/types";
import { Hero } from "@/features/home/hero/hero";
import { About } from "@/features/home/sections/about";
import { Build } from "@/features/home/sections/build";
import { Closing } from "@/features/home/sections/closing";
import { Collaborate } from "@/features/home/sections/collaborate";
import { Hire } from "@/features/home/sections/hire";
import { Improve } from "@/features/home/sections/improve";
import { Introduction } from "@/features/home/sections/introduction";
import { Process } from "@/features/home/sections/process";
import { Services } from "@/features/home/sections/services";
import type { HomeSectionProps } from "@/features/home/sections/types";
import { Work } from "@/features/home/sections/work";

// Title, description and sharing data come from the brand (root layout).
export const metadata: Metadata = { alternates: { canonical: "/" } };

const sections: Record<HomeSectionId, ComponentType<HomeSectionProps>> = {
  hero: Hero,
  introduction: Introduction,
  work: Work,
  build: Build,
  services: Services,
  hire: Hire,
  collaborate: Collaborate,
  improve: Improve,
  process: Process,
  about: About,
  closing: Closing,
};

/** Homepage: which sections appear, and in what order, is content. */
export default async function HomePage() {
  const content = await getHomepage();
  // The work has its own page, opened from the hero's first button: the home page does not repeat it.
  const shown = content.sections.filter((s) => s.id !== "work");
  const guideAfter = "hero";
  return shown.map((settings) => {
    const Component = sections[settings.id];
    return (
      <Fragment key={settings.id}>
        <Component settings={settings} content={content} />
        {settings.id === guideAfter ? <GuideSection /> : null}
      </Fragment>
    );
  });
}
