import type { ReactNode } from "react";
import { Brand, RidgeLine } from "@/components/brand";

// Split layout for sign-in / sign-up: the form on the left, a quiet Lapis
// panel on the right (hidden on small screens, where the form is all that matters).
export function AuthFrame({ title, intro, children, aside }: { title: string; intro?: string; children: ReactNode; aside: string }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Brand />
        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 py-12">
          <div>
            <h1 className="h1">{title}</h1>
            {intro && <p className="mt-2 text-sm text-ink-soft">{intro}</p>}
          </div>
          {children}
        </main>
      </div>
      <aside className="relative hidden overflow-hidden bg-lapis-deep lg:block" aria-hidden="true">
        <p className="relative z-10 max-w-[30ch] px-12 pt-24 font-display text-2xl leading-snug font-medium text-white/95">
          {aside}
        </p>
        <RidgeLine className="absolute inset-x-0 bottom-0 h-56 w-full opacity-90 [&_path:nth-of-type(2)]:stroke-white/80" />
      </aside>
    </div>
  );
}
