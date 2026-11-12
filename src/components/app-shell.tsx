import type { ReactNode } from "react";
import { logoutAction } from "@/app/login/actions";
import { SubmitButton } from "@/components/submit-button";
import { Brand } from "@/components/brand";
import { NavLinks, type NavItem } from "@/components/nav-links";

// Shared frame for the admin, teacher and student areas: brand, section nav
// with an active indicator, the role, and sign-out.
export function AppShell({
  role,
  home,
  items,
  children,
  wide = false,
}: {
  role: string;
  home: string;
  items: NavItem[];
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 sm:gap-6 sm:px-5">
          <div className="py-3">
            <Brand href={home} subtitle={role} />
          </div>
          <NavLinks items={items} />
          <form action={logoutAction} className="ml-auto">
            <SubmitButton pendingText="Signing out…" className="btn btn-quiet shrink-0 text-sm whitespace-nowrap">
              Sign out
            </SubmitButton>
          </form>
        </div>
      </header>
      <main className={`mx-auto w-full px-5 py-8 ${wide ? "max-w-6xl" : "max-w-4xl"}`}>{children}</main>
    </div>
  );
}
