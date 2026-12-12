"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { STATUS_ORDER, statusLabel } from "@/lib/status";
import type { RequestStatus } from "@/lib/types";
import { useToast } from "@/components/ui/toast";
import { updateRequestStatus } from "@/server/actions/admin";
import { cn } from "@/lib/cn";

/** Greitas būsenos keitimas tiesiai iš lentelės. */
export function QuickStatus({ requestId, status, title }: { requestId: string; status: RequestStatus; title: string }) {
  const router = useRouter();
  const toast = useToast();
  const [value, setValue] = useState(status);
  const [pending, start] = useTransition();
  return (
    <select
      aria-label={`Keisti būseną: ${title}`}
      value={value}
      disabled={pending}
      onChange={(e) => {
        const next = e.target.value as RequestStatus;
        const prev = value;
        setValue(next);
        start(async () => {
          const res = await updateRequestStatus(requestId, next);
          if (!res.ok) {
            setValue(prev);
            toast.show({ tone: "error", title: res.error });
          } else {
            toast.show({ tone: "success", title: `Būsena: ${statusLabel(next, "admin")}` });
            router.refresh();
          }
        });
      }}
      className={cn("h-9 max-w-[200px] cursor-pointer rounded-lg border border-border bg-surface px-2.5 pr-7 text-[0.82rem] font-medium text-ink shadow-xs hover:border-border-strong focus:border-accent focus:ring-4 focus:ring-[var(--accent-ring)] focus:outline-none", pending && "opacity-60")}
    >
      {STATUS_ORDER.map((s) => (
        <option key={s} value={s}>
          {statusLabel(s, "admin")}
        </option>
      ))}
    </select>
  );
}
