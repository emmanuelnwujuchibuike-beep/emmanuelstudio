import { Fragment, type ComponentType } from "react";
import { GuideSection } from "@/features/guide/guide-section";
import type { HomeSectionId } from "./content/types";
import { Hero } from "./hero/hero";
import { About } from "./sections/about";
import { Build } from "./sections/build";
import { Closing } from "./sections/closing";
import { Collaborate } from "./sections/collaborate";
import { Hire } from "./sections/hire";
import { Improve } from "./sections/improve";
import { Introduction } from "./sections/introduction";
import { Process } from "./sections/process";
import { Services } from "./sections/services";
import type { HomeSectionProps } from "./sections/types";
import { Work } from "./sections/work";
import type { HomepageContent } from "./content/types";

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

/** The homepage sections, in order: used by the public page and the admin's draft preview. */
export function HomeSections({ content }: { content: HomepageContent }) {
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
