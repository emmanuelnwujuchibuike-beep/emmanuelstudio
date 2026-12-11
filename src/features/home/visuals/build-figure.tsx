import type { ReactNode } from "react";
import type { BuildFigure as Kind } from "../content/types";

const frame = <rect x="20" y="30" width="360" height="240" rx="10" />;

/** Line drawings, one per kind of product. `a` strokes are the accent. */
const drawings: Record<Kind, ReactNode> = {
  website: (
    <>
      {frame}
      <path d="M20 62H380" />
      <path d="M38 46h.1M54 46h.1M70 46h.1" strokeWidth="6" />
      <path className="a" d="M50 110H210M50 136H170" strokeWidth="6" />
      <path d="M50 170H190M50 186H176" />
      <rect x="50" y="210" width="80" height="30" rx="15" />
      <path className="a" d="M240 250C240 150 300 190 300 120S350 92 380 92" />
      <path d="M270 270C270 190 330 200 330 150S360 124 380 124M300 270C300 220 352 226 352 186S370 164 380 160" />
    </>
  ),
  application: (
    <>
      {frame}
      <path d="M110 30V270M20 76H110" />
      <path d="M42 106H88M42 132H80M42 158H88M42 184H72" />
      <rect className="a" x="134" y="54" width="104" height="80" rx="6" />
      <rect x="254" y="54" width="104" height="80" rx="6" />
      <path className="a" d="M148 116l22-24 20 14 30-32" />
      <path d="M134 164H358M134 194H358M134 224H358" />
      <path className="a" d="M134 246H290" strokeWidth="4" />
    </>
  ),
  saas: (
    <>
      <path className="a" d="M200 30 350 100 200 170 50 100Z" />
      <path d="M50 136 200 206 350 136M50 172 200 242 350 172M50 208 200 278 350 208" />
      <path d="M50 100V208M350 100V208" strokeDasharray="3 6" />
      <circle className="a" cx="200" cy="100" r="22" />
      <path d="M122 96 152 110M248 110 278 96" />
    </>
  ),
  commerce: (
    <>
      <rect x="30" y="40" width="150" height="190" rx="8" />
      <path className="a" d="M64 190C64 120 88 140 100 84c10 54 46 40 46 106Z" />
      <path d="M30 206H180M46 218H96" />
      <rect x="200" y="40" width="80" height="90" rx="8" />
      <rect x="296" y="40" width="80" height="90" rx="8" />
      <path d="M206 170h22l22 70h84l20-52H236" />
      <circle className="a" cx="262" cy="262" r="10" />
      <circle className="a" cx="324" cy="262" r="10" />
    </>
  ),
  business: (
    <>
      <rect x="24" y="110" width="84" height="80" rx="8" />
      <rect x="158" y="40" width="84" height="80" rx="8" />
      <rect x="158" y="180" width="84" height="80" rx="8" />
      <rect className="a" x="292" y="110" width="84" height="80" rx="8" />
      <path d="M108 140C134 140 132 80 158 80M108 160C134 160 132 220 158 220M242 220C268 220 266 160 292 160" />
      <path className="a" d="M242 80C268 80 266 140 292 140" />
      <path d="M42 134H90M42 152H78M176 66H224M176 84H208M176 206H224M176 224H208" />
      <path className="a" d="M316 152l14 14 26-32" />
    </>
  ),
  tool: (
    <>
      <path d="M90 220A120 120 0 1 1 310 220" />
      <path className="a" d="M90 220A120 120 0 0 1 270 72" strokeWidth="6" />
      <path className="a" d="M200 172 262 98" />
      <circle cx="200" cy="172" r="14" />
      <path d="M96 96l12 12M60 172H80M320 172H340" />
      <path d="M120 264H280" />
      <circle className="a" cx="232" cy="264" r="11" />
    </>
  ),
  prototype: (
    <>
      <path d="M200 30H30a10 10 0 0 0-10 10V260a10 10 0 0 0 10 10H200" strokeDasharray="7 7" />
      <path className="a" d="M200 30H370a10 10 0 0 1 10 10V260a10 10 0 0 1-10 10H200Z" />
      <path d="M50 70H170M50 100H140" strokeDasharray="7 7" />
      <rect x="50" y="140" width="110" height="90" strokeDasharray="7 7" />
      <path className="a" d="M230 70H340M230 96H310" strokeWidth="5" />
      <rect className="a" x="230" y="140" width="120" height="90" rx="8" />
      <path className="a" d="m276 162 32 23-32 23Z" />
    </>
  ),
};

export function BuildFigure({ kind, className }: { kind: Kind; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 400 300"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {drawings[kind]}
    </svg>
  );
}
