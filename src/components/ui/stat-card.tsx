import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function StatCard({ label, value, icon, hint, href, tone = "neutral" }: { label: string; value: number | string; icon: ReactNode; hint?: string; href?: string; tone?: "neutral" | "accent" | "warning" | "success" | "violet" | "danger" | "info" }) {
  const tones = {
    neutral: "bg-surface-3 text-ink-2",
    accent: "bg-accent-soft text-accent",
    warning: "bg-warning-soft text-warning",
    success: "bg-success-soft text-success",
    violet: "bg-violet-soft text-violet",
    danger: "bg-danger-soft text-danger",
    info: "bg-info-soft text-info",
  } as const;
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[0.82rem] leading-snug font-medium text-muted">{label}</p>
        <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg [&_svg]:size-4", tones[tone])} aria-hidden>
          {icon}
        </span>
      </div>
      <p className="mt-3 font-display text-[1.75rem] leading-none font-bold tracking-[-0.03em] text-ink tabular-nums">{value}</p>
      {hint ? <p className="mt-1.5 text-xs text-subtle">{hint}</p> : null}
    </>
  );
  const cls = "block rounded-2xl border border-border bg-surface p-4 shadow-xs sm:p-5";
  return href ? (
    <Link href={href} className={cn(cls, "transition-[border-color,box-shadow] hover:border-border-strong hover:shadow-md")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
