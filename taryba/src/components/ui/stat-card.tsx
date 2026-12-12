import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";

export function StatCard({ label, value, hint, icon: Icon, href, tone = "neutral" }: { label: string; value: ReactNode; hint?: ReactNode; icon?: LucideIcon; href?: string; tone?: "neutral" | "accent" | "warning" | "success" | "danger" }) {
  const toneCls = {
    neutral: "bg-surface-3 text-ink-2",
    accent: "bg-accent-soft text-accent",
    warning: "bg-warning-soft text-warning",
    success: "bg-success-soft text-success",
    danger: "bg-danger-soft text-danger",
  }[tone];
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-muted">{label}</p>
        {Icon ? (
          <span className={cn("grid size-8 place-items-center rounded-lg", toneCls)}>
            <Icon className="size-4" aria-hidden />
          </span>
        ) : null}
      </div>
      <p className="mt-2 text-[28px] leading-none font-semibold tracking-tight text-ink tabular-nums">{value}</p>
      {hint ? <p className="mt-2 text-[13px] text-muted">{hint}</p> : null}
    </>
  );
  const cls = "block rounded-xl border border-border bg-surface p-4 shadow-xs";
  return href ? (
    <Link href={href} className={cn(cls, "transition-shadow hover:shadow-sm hover:border-border-strong")}>
      {content}
    </Link>
  ) : (
    <div className={cls}>{content}</div>
  );
}
