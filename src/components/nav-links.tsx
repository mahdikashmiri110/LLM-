"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; exact?: boolean };

// Section tabs. The current section gets a Lapis bar under it; the bar
// slides in (scale from the centre) when you switch, so the eye follows
// where you went.
export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  // The most specific matching item wins, so /student/majors doesn't also light up /student.
  const active = items
    .filter((i) => (i.exact ? pathname === i.href : pathname === i.href || pathname.startsWith(`${i.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav aria-label="Sections" className="-mb-px flex gap-1 overflow-x-auto text-sm">
      {items.map((item) => {
        const isActive = item.href === active;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`group relative whitespace-nowrap px-3 py-4 font-medium transition-colors ${
              isActive ? "text-lapis" : "text-ink-soft hover:text-ink"
            }`}
          >
            {item.label}
            <span
              aria-hidden="true"
              className={`absolute inset-x-2 bottom-0 h-0.5 origin-center rounded-full bg-lapis transition-transform duration-300 ease-[var(--ease-out-quint)] ${
                isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-50 group-hover:bg-line-strong"
              }`}
            />
          </Link>
        );
      })}
    </nav>
  );
}
