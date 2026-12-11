import type { ReactNode } from "react";
import type { Cadence as Kind } from "../content/types";

const bar = (x: number, width: number) => <rect key={x} x={x} y="6" width={width} height="12" rx="2" />;

/** The rhythm of an engagement as a small timeline: how often, how long. */
const rhythms: Record<Kind, ReactNode> = {
  project: bar(0, 132),
  month: [0, 41, 82, 123, 164].map((x) => bar(x, 29)),
  week: Array.from({ length: 5 }, (_, w) => [0, 1].map((d) => bar(w * 41 + d * 12, 9))),
  hour: bar(96, 7),
  ongoing: (
    <>
      <rect y="11" width="196" height="2" />
      {[12, 74, 92, 150].map((x) => bar(x, 5))}
    </>
  ),
  custom: (
    <rect x="1" y="6.5" width="190" height="11" rx="2" fill="none" stroke="currentColor" strokeDasharray="4 4" />
  ),
};

export function Cadence({ kind }: { kind: Kind }) {
  return (
    <svg aria-hidden viewBox="0 0 196 24" fill="currentColor" className="h-6 w-[12.25rem] text-champagne">
      <rect y="23" width="196" height="1" opacity="0.35" />
      {rhythms[kind]}
    </svg>
  );
}
