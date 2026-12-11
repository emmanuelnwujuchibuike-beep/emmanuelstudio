/**
 * Design tokens for use in JavaScript (GSAP, Three.js, canvas, charts).
 *
 * The CSS custom properties in `src/styles/tokens.css` are the source of
 * truth for anything rendered with CSS. This file mirrors only the values
 * that JavaScript needs. When changing a value, change it in both places.
 */

export const palette = {
  canvas: "#08080a",
  canvasRaised: "#0d0d11",
  surface1: "#131318",
  surface2: "#1a1a21",
  surface3: "#23232c",
  paper: "#f3f0e9",
  carton: "#eadfcb",
  ink: "#f2f0eb",
  inkSecondary: "#b3b0ab",
  inkMuted: "#8b8992",
  violet: "#9584ff",
  electric: "#4f8dff",
  champagne: "#d8c6a0",
  success: "#5cc79a",
  warning: "#e2b65e",
  danger: "#e4646c",
} as const;

/** Motion timing — mirrors --duration-* and --ease-* in tokens.css. */
export const motion = {
  duration: {
    instant: 0.12,
    fast: 0.24,
    base: 0.45,
    slow: 0.8,
    cinematic: 1.2,
  },
  /** Cubic-bezier tuples for Framer Motion. */
  ease: {
    out: [0.16, 1, 0.3, 1] as const,
    inOut: [0.65, 0, 0.35, 1] as const,
    emphasized: [0.2, 0, 0, 1] as const,
  },
  /** Equivalent GSAP ease names. */
  gsapEase: {
    out: "expo.out",
    inOut: "power3.inOut",
    emphasized: "power4.out",
  },
  /** Default reveal travel distance in px. Transforms only — never layout. */
  revealDistance: 32,
  stagger: 0.08,
} as const;

export const breakpoints = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1536,
} as const;
