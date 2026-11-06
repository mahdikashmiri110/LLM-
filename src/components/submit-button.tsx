"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

// A plain <form action={serverAction}> still works with zero JS — this just
// adds a pending indicator when JS *is* running, via React's useFormStatus.
// Must be rendered as a descendant of the <form> it reports on.
export function SubmitButton({
  children,
  pendingText,
  className,
}: {
  children: ReactNode;
  pendingText?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? pendingText ?? "Saving…" : children}
    </button>
  );
}
