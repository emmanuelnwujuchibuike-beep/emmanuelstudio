import type { ProjectArt as ProjectArtKind } from "../types";

/**
 * Built-in preview artwork: abstract interfaces with no words or figures,
 * so nothing reads as a real client or result. Used while a project
 * has no picture. Decorative (aria-hidden); resolution independent.
 */
export function ProjectArt({ kind, scope }: { kind: ProjectArtKind; scope: string }) {
  const Art = { storefront: Storefront, dashboard: Dashboard, mobile: Mobile }[kind];
  return (
    <svg aria-hidden viewBox="0 0 1200 800" preserveAspectRatio={kind === "dashboard" ? "xMinYMid slice" : "xMidYMid slice"} className="size-full max-w-none">
      <Art scope={scope} />
    </svg>
  );
}

function Storefront({ scope }: { scope: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${scope}-sf-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e9e2d3" />
          <stop offset="1" stopColor="#cdbf9f" />
        </linearGradient>
        <linearGradient id={`${scope}-sf-cloth`} x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0" stopColor="#2a3f8f" />
          <stop offset="0.28" stopColor="#4f7be8" />
          <stop offset="0.45" stopColor="#16255e" />
          <stop offset="0.68" stopColor="#5d86ee" />
          <stop offset="1" stopColor="#101b48" />
        </linearGradient>
        <linearGradient id={`${scope}-sf-cloth2`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#9dbaff" />
          <stop offset="0.4" stopColor="#2c4aa8" />
          <stop offset="1" stopColor="#0c1538" />
        </linearGradient>
        <filter id={`${scope}-sf-sh`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="30" stdDeviation="34" floodColor="#4a3c1c" floodOpacity="0.32" />
        </filter>
        <clipPath id={`${scope}-sf-clip`}>
          <rect x="110" y="96" width="980" height="760" rx="14" />
        </clipPath>
      </defs>
      <rect width="1200" height="800" fill={`url(#${scope}-sf-bg)`} />
      <rect x="110" y="96" width="980" height="760" rx="14" fill="#faf8f3" filter={`url(#${scope}-sf-sh)`} />
      <g clipPath={`url(#${scope}-sf-clip)`}>
        <rect x="560" y="96" width="530" height="760" fill="#e6dfd0" />
        {/* A length of blue cloth, hung */}
        <path d="M650 140 C720 110 770 170 830 150 S950 110 1010 150 C1000 300 1040 420 1000 560 S1030 700 1010 830 L660 830 C630 720 690 610 655 500 S680 280 650 140Z" fill={`url(#${scope}-sf-cloth)`} />
        <path d="M705 150 C760 300 690 420 740 560 S720 720 745 830 L705 830 C680 700 715 600 690 500 S720 300 690 146Z" fill={`url(#${scope}-sf-cloth2)`} opacity="0.75" />
        <path d="M900 132 C870 290 930 400 890 540 S930 720 900 830 L945 830 C960 700 915 600 940 480 S920 280 945 130Z" fill={`url(#${scope}-sf-cloth2)`} opacity="0.6" />
        <path d="M650 140 C720 110 770 170 830 150 S950 110 1010 150" fill="none" stroke="#f3f0e9" strokeWidth="5" />
        <circle cx="166" cy="148" r="11" fill="#121216" />
        <rect x="190" y="142" width="86" height="12" rx="6" fill="#121216" />
        {[380, 440, 500].map((x) => (
          <rect key={x} x={x} y="144" width="38" height="8" rx="4" fill="#a9a293" />
        ))}
        <rect x="156" y="290" width="330" height="46" rx="6" fill="#121216" />
        <rect x="156" y="352" width="250" height="46" rx="6" fill="#121216" />
        <rect x="156" y="430" width="300" height="11" rx="5" fill="#b9b1a0" />
        <rect x="156" y="454" width="260" height="11" rx="5" fill="#b9b1a0" />
        <rect x="156" y="510" width="176" height="58" rx="29" fill="#121216" />
        <rect x="200" y="534" width="88" height="10" rx="5" fill="#faf8f3" />
        {["#2c4aa8", "#b89a62", "#6c6a72"].map((c, i) => (
          <circle key={c} cx={372 + i * 46} cy="539" r="15" fill={c} />
        ))}
        {[156, 278, 400].map((x, i) => (
          <rect key={x} x={x} y="660" width="104" height="160" rx="8" fill={["#dfe5f5", "#ece3d0", "#dcdad6"][i]} />
        ))}
      </g>
    </>
  );
}

function Dashboard({ scope }: { scope: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${scope}-db-bg`} cx="0.75" cy="0.1" r="1">
          <stop offset="0" stopColor="#2b3a78" />
          <stop offset="0.55" stopColor="#12162e" />
          <stop offset="1" stopColor="#0b0c16" />
        </radialGradient>
        <linearGradient id={`${scope}-db-area`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4f8dff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#4f8dff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="1200" height="800" fill={`url(#${scope}-db-bg)`} />
      <g transform="translate(96 84)">
        <rect width="1140" height="800" rx="18" fill="#0d0f1a" stroke="#ffffff" strokeOpacity="0.12" />
        <rect width="92" height="800" rx="18" fill="#131627" />
        {[70, 140, 210, 280].map((y, i) => (
          <rect key={y} x="32" y={y} width="28" height="28" rx="8" fill={i === 1 ? "#d8c6a0" : "#2c3150"} />
        ))}
        <rect x="136" y="60" width="210" height="20" rx="10" fill="#f2f0eb" />
        <rect x="136" y="96" width="130" height="10" rx="5" fill="#5a6088" />
        <path d="M136 430 C210 420 240 340 310 350 S420 400 480 320 S600 210 680 250 S760 300 790 270 L790 470 H136Z" fill={`url(#${scope}-db-area)`} />
        <path d="M136 430 C210 420 240 340 310 350 S420 400 480 320 S600 210 680 250 S760 300 790 270" fill="none" stroke="#8db5ff" strokeWidth="4" />
        <path d="M136 460 C230 450 300 420 380 430 S560 380 640 390 S740 370 790 380" fill="none" stroke="#d8c6a0" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />
        <circle cx="680" cy="250" r="9" fill="#0d0f1a" stroke="#f2f0eb" strokeWidth="4" />
        {[0, 1, 2, 3].map((r) => (
          <g key={r} transform={`translate(136 ${530 + r * 58})`}>
            <circle cx="14" cy="14" r="14" fill={["#4f8dff", "#9584ff", "#d8c6a0", "#2c3150"][r]} />
            <rect x="46" y="8" width={[190, 150, 220, 170][r]} height="11" rx="5" fill="#aab0d0" />
            <rect x="380" y="8" width={[260, 180, 320, 90][r]} height="11" rx="5" fill={["#4f8dff", "#9584ff", "#d8c6a0", "#3b4168"][r]} />
            <rect x="0" y="44" width="654" height="1" fill="#ffffff" opacity="0.08" />
          </g>
        ))}
        <g transform="translate(946 270)" fill="none" strokeWidth="26" strokeLinecap="round">
          <circle r="104" stroke="#1d2140" />
          <circle r="104" stroke="#9584ff" strokeDasharray="270 700" transform="rotate(-90)" />
          <circle r="104" stroke="#d8c6a0" strokeDasharray="120 700" transform="rotate(72)" />
        </g>
        {[460, 520, 580].map((y, i) => (
          <rect key={y} x="850" y={y} width={[190, 140, 168][i]} height="11" rx="5" fill="#4a5078" />
        ))}
      </g>
    </>
  );
}

function Mobile({ scope }: { scope: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${scope}-mb-bg`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#b7abff" />
          <stop offset="0.5" stopColor="#7d6be0" />
          <stop offset="1" stopColor="#35278a" />
        </linearGradient>
        <linearGradient id={`${scope}-mb-hero`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ebdfc4" />
          <stop offset="1" stopColor="#c99e7a" />
        </linearGradient>
        <filter id={`${scope}-mb-sh`} x="-30%" y="-20%" width="160%" height="150%">
          <feDropShadow dx="0" dy="34" stdDeviation="30" floodColor="#150c46" floodOpacity="0.5" />
        </filter>
      </defs>
      <rect width="1200" height="800" fill={`url(#${scope}-mb-bg)`} />
      <circle cx="600" cy="420" r="330" fill="#ffffff" opacity="0.1" />
      <g transform="translate(690 120) rotate(9)" filter={`url(#${scope}-mb-sh)`}>
        <rect width="300" height="620" rx="46" fill="#121216" />
        <rect x="10" y="10" width="280" height="600" rx="37" fill="#1b1a26" />
        {[0, 1, 2, 3, 4].map((r) => (
          <g key={r} transform={`translate(34 ${90 + r * 98})`}>
            <rect width="232" height="78" rx="18" fill={r === 1 ? "#9584ff" : "#2a2838"} />
            <rect x="20" y="22" width={r % 2 ? 110 : 84} height="11" rx="5" fill={r === 1 ? "#121216" : "#dcd8ea"} />
            <rect x="20" y="46" width="60" height="9" rx="4" fill={r === 1 ? "#3a2f8c" : "#6f6b84"} />
          </g>
        ))}
      </g>
      <g transform="translate(400 70) rotate(-5)" filter={`url(#${scope}-mb-sh)`}>
        <rect width="320" height="660" rx="50" fill="#121216" />
        <rect x="10" y="10" width="300" height="640" rx="41" fill="#faf8f3" />
        <rect x="120" y="26" width="80" height="20" rx="10" fill="#121216" />
        <rect x="34" y="74" width="150" height="20" rx="9" fill="#121216" />
        <rect x="34" y="106" width="96" height="10" rx="5" fill="#a9a293" />
        <rect x="34" y="140" width="252" height="150" rx="22" fill={`url(#${scope}-mb-hero)`} />
        <path d="M34 250 C90 190 150 280 210 220 S270 210 286 200 V268 A22 22 0 0 1 264 290 H56 A22 22 0 0 1 34 268Z" fill="#8a5b3c" opacity="0.35" />
        {Array.from({ length: 21 }, (_, i) => (
          <circle
            key={i}
            cx={50 + (i % 7) * 37}
            cy={334 + Math.floor(i / 7) * 42}
            r={i === 9 ? 18 : 5}
            fill={i === 9 ? "#6249e0" : i > 9 && i < 13 ? "#121216" : "#cfc8b8"}
          />
        ))}
        {[0, 1, 2].map((i) => (
          <rect key={i} x={34 + i * 88} y="468" width="76" height="44" rx="22" fill={i === 1 ? "#121216" : "#ebe5d8"} />
        ))}
        <rect x="34" y="546" width="252" height="62" rx="31" fill="#6249e0" />
        <rect x="112" y="572" width="96" height="11" rx="5" fill="#ffffff" />
      </g>
    </>
  );
}
