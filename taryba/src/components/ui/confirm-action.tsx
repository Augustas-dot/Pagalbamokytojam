"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { Button } from "./button";
import type { FormState } from "@/lib/types";

/**
 * Mygtukas su patvirtinimo langu (naudojamas trynimui ir kitiems
 * negrįžtamiems veiksmams). Veiksmas vykdomas tik patvirtinus.
 */
export function ConfirmAction({
  action,
  title,
  description,
  confirmLabel = "Patvirtinti",
  children,
  variant = "secondary",
  size = "sm",
  danger = true,
}: {
  action: () => Promise<FormState | void>;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  children: ReactNode;
  variant?: "secondary" | "ghost" | "danger" | "primary";
  size?: "sm" | "md";
  danger?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <Button type="button" variant={variant} size={size} onClick={() => { setError(null); ref.current?.showModal(); }}>
        {children}
      </Button>
      <dialog
        ref={ref}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-border bg-surface p-0 text-ink shadow-lg open:animate-rise"
        aria-labelledby="confirm-title"
      >
        <div className="p-5">
          <h2 id="confirm-title" className="text-base font-semibold">{title}</h2>
          {description ? <div className="mt-2 text-sm text-muted">{description}</div> : null}
          {error ? <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p> : null}
        </div>
        <div className="flex justify-end gap-2 border-t border-border bg-surface-2 px-5 py-3">
          <Button type="button" variant="secondary" onClick={() => ref.current?.close()} disabled={pending}>
            Atšaukti
          </Button>
          <Button
            type="button"
            variant={danger ? "danger" : "primary"}
            loading={pending}
            onClick={() =>
              start(async () => {
                const res = await action();
                if (res && res.error) setError(res.error);
                else ref.current?.close();
              })
            }
          >
            {confirmLabel}
          </Button>
        </div>
      </dialog>
    </>
  );
}
