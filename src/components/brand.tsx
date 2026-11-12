import type { CSSProperties } from "react";
import Link from "next/link";

// The Alatau ridge — the range above Almaty — is the one signature element:
// a small mark in the header, and a full-width line on the landing page.

// Peaks for the small mark, drawn on a 32 × 20 grid.
export function RidgeMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 20" aria-hidden="true" className={className}>
      <path
        d="M1 18 L9 7 L13 12 L19 3 L25 11 L28 8 L31 18"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path d="M17.2 5.6 L19 3 L20.9 5.6" fill="none" stroke="var(--color-saffron)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Brand({ href = "/", subtitle }: { href?: string; subtitle?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 text-ink" aria-label="LMS home">
      <RidgeMark className="h-5 w-8 text-lapis" />
      <span className="font-display text-[0.95rem] font-semibold tracking-tight">LMS</span>
      {subtitle && <span className="hidden text-sm text-muted sm:inline">{subtitle}</span>}
    </Link>
  );
}

// A long ridge silhouette. `draw` animates the stroke once (landing page only).
const RIDGE_PATH =
  "M0 150 L60 128 L110 138 L170 96 L215 118 L270 70 L320 104 L365 88 L420 120 L470 58 L520 92 L560 74 L610 30 L650 62 L700 48 L760 96 L810 72 L860 110 L910 84 L965 118 L1010 92 L1060 126 L1120 104 L1200 132";

export function RidgeLine({ draw = false, className = "" }: { draw?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="ridge-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-lapis)" stopOpacity="0.10" />
          <stop offset="100%" stopColor="var(--color-lapis)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${RIDGE_PATH} L1200 160 L0 160 Z`} fill="url(#ridge-fill)" className={draw ? "fade-in [animation-delay:1.2s]" : ""} />
      <path
        d={RIDGE_PATH}
        fill="none"
        stroke="var(--color-lapis)"
        strokeWidth="2"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        className={draw ? "ridge-draw" : ""}
        style={draw ? ({ "--ridge-length": 1500 } as CSSProperties) : undefined}
        pathLength={1500}
      />
      {/* Snow on the highest peak, appearing after the line arrives. */}
      <path
        d="M592 54 L610 30 L630 47"
        fill="none"
        stroke="var(--color-saffron)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        className={draw ? "fade-in [animation-delay:1.6s]" : ""}
      />
    </svg>
  );
}
