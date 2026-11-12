import Link from "next/link";

// "Back to …" link with a chevron that nudges left on hover.
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="group inline-flex w-fit items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-lapis">
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 transition-transform duration-200 group-hover:-translate-x-0.5">
        <path d="M10 3.5 L5.5 8 L10 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {children}
    </Link>
  );
}
