"use client";

import { useRef, type ReactNode } from "react";

/**
 * GET forma, kuri pateikiama automatiškai pakeitus pasirinkimą.
 * Be JavaScript veikia kaip įprasta forma su mygtuku „Rodyti“.
 */
export function AutoSubmitForm({ children, className, action }: { children: ReactNode; className?: string; action: string }) {
  const ref = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  return (
    <form
      ref={ref}
      action={action}
      method="get"
      role="search"
      className={className}
      onChange={(e) => {
        const t = e.target as HTMLElement;
        if (timer.current) clearTimeout(timer.current);
        const delay = t instanceof HTMLInputElement && t.type === "search" ? 450 : 0;
        timer.current = setTimeout(() => ref.current?.requestSubmit(), delay);
      }}
    >
      {children}
    </form>
  );
}
