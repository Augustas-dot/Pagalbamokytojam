import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function EmptyState({ icon, title, description, action, className }: { icon?: ReactNode; title: string; description?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-12 text-center sm:py-16", className)}>
      {icon ? (
        <div className="mb-5 flex size-14 items-center justify-center rounded-2xl border border-border bg-surface-2 text-muted shadow-xs [&_svg]:size-6">
          {icon}
        </div>
      ) : null}
      <h3 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">{title}</h3>
      {description ? <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{description}</p> : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
