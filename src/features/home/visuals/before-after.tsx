"use client";

import { useState, type CSSProperties } from "react";

/**
 * Drag to compare a neglected website with the same one put right. A native
 * range input does the work, so it is keyboard and screen-reader friendly;
 * the pictures are decorative.
 */
export function BeforeAfter({ className }: { className?: string }) {
  const [split, setSplit] = useState(50);
  return (
    <figure className={className}>
      <div
        className="before-after relative aspect-[5/4] w-full overflow-hidden rounded-sm bg-black shadow-lg"
        style={{ "--split": `${split}%` } as CSSProperties}
      >
        <svg aria-hidden viewBox="0 0 1000 800" className="absolute inset-0 size-full">
          <After />
        </svg>
        <svg aria-hidden viewBox="0 0 1000 800" className="ba-before absolute inset-0 size-full">
          <Before />
        </svg>
        <span aria-hidden className="ba-line absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white" />
        <span
          aria-hidden
          className="ba-line absolute top-1/2 flex size-12 -translate-1/2 items-center justify-center rounded-full bg-white text-black shadow-md"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="m8 7-5 5 5 5M16 7l5 5-5 5" />
          </svg>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={split}
          onChange={(e) => setSplit(Number(e.target.value))}
          aria-label="Compare a neglected website with an improved one"
          aria-valuetext={`${split}% before, ${100 - split}% after`}
          className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0"
        />
      </div>
      <figcaption className="type-body-sm mt-3 flex justify-between gap-4 text-ink-secondary">
        <span>Before</span>
        <span>Drag to compare (illustration)</span>
        <span>After</span>
      </figcaption>
    </figure>
  );
}

function Before() {
  return (
    <>
      <rect width="1000" height="800" fill="#c9cdd2" />
      <rect width="1000" height="92" fill="#3d5a80" />
      <rect x="30" y="24" width="180" height="44" fill="#e7e2c8" />
      {[300, 410, 506, 640, 742, 860].map((x, i) => (
        <rect key={x} x={x} y={i === 3 ? 44 : 34} width="84" height="22" fill={i === 1 ? "#c44" : "#9fb2c8"} />
      ))}
      {/* Error strip */}
      <rect y="92" width="1000" height="58" fill="#f6d4d0" />
      <path d="M44 138 62 104 80 138Z" fill="#b3261e" />
      <rect x="100" y="114" width="430" height="14" fill="#b3261e" opacity="0.7" />
      {/* Missing image */}
      <rect x="30" y="180" width="560" height="300" fill="#fff" stroke="#8c9196" strokeWidth="3" />
      <path d="M30 180 590 480M590 180 30 480" stroke="#c3c7cb" strokeWidth="3" />
      <rect x="270" y="300" width="80" height="60" fill="#fff" stroke="#8c9196" strokeWidth="3" />
      {/* Crowded, overlapping column */}
      <rect x="560" y="214" width="410" height="330" fill="#fffbe0" stroke="#b9a94a" strokeWidth="3" />
      {Array.from({ length: 11 }, (_, i) => (
        <rect key={i} x="584" y={240 + i * 26} width={[350, 320, 362, 300, 344, 250, 362, 330, 290, 352, 180][i]} height="11" fill="#7d7a66" />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(${30 + i * 238} ${[590, 570, 602, 590][i]})`}>
          <rect width="214" height="170" fill={["#e4e4e4", "#dfe7d0", "#e4e4e4", "#f0dada"][i]} stroke="#8c9196" strokeWidth="2" />
          <rect x="14" y="16" width="150" height="20" fill="#3d5a80" />
          <path d="M14 56H190M14 76H180M14 96H196M14 116H130" stroke="#8c9196" strokeWidth="8" />
        </g>
      ))}
    </>
  );
}

function After() {
  return (
    <>
      <defs>
        <linearGradient id="ba-sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8db5ff" />
          <stop offset="0.5" stopColor="#3f5fc9" />
          <stop offset="1" stopColor="#141d4d" />
        </linearGradient>
      </defs>
      <rect width="1000" height="800" fill="#faf8f3" />
      <rect x="60" y="42" width="30" height="30" rx="15" fill="#121216" />
      <rect x="104" y="50" width="110" height="14" rx="7" fill="#121216" />
      {[560, 650, 740].map((x) => (
        <rect key={x} x={x} y="52" width="58" height="10" rx="5" fill="#9b968a" />
      ))}
      <rect x="836" y="34" width="104" height="46" rx="23" fill="#121216" />
      <rect x="60" y="160" width="360" height="46" rx="8" fill="#121216" />
      <rect x="60" y="222" width="290" height="46" rx="8" fill="#121216" />
      <rect x="60" y="304" width="320" height="12" rx="6" fill="#b5af9f" />
      <rect x="60" y="330" width="270" height="12" rx="6" fill="#b5af9f" />
      <rect x="60" y="388" width="176" height="60" rx="30" fill="#3f5fc9" />
      <rect x="500" y="130" width="440" height="380" rx="18" fill="url(#ba-sky)" />
      <path d="M500 430C600 330 680 470 780 380S900 330 940 300V492a18 18 0 0 1-18 18H518a18 18 0 0 1-18-18Z" fill="#0c1338" opacity="0.65" />
      <circle cx="836" cy="222" r="44" fill="#ebdfc4" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${60 + i * 304} 580)`}>
          <path d="M0 0H272" stroke="#121216" strokeWidth="2" />
          <rect y="28" width="150" height="18" rx="8" fill="#121216" />
          <rect y="70" width="240" height="11" rx="5" fill="#b5af9f" />
          <rect y="94" width="200" height="11" rx="5" fill="#b5af9f" />
        </g>
      ))}
    </>
  );
}
