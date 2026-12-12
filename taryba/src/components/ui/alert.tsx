import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";

const map = {
  info: { cls: "bg-info-soft text-info border-info/20", Icon: Info },
  success: { cls: "bg-success-soft text-success border-success/20", Icon: CheckCircle2 },
  warning: { cls: "bg-warning-soft text-warning border-warning/25", Icon: AlertTriangle },
  danger: { cls: "bg-danger-soft text-danger border-danger/20", Icon: XCircle },
};

export function Alert({ tone = "info", title, children, className }: { tone?: keyof typeof map; title?: ReactNode; children?: ReactNode; className?: string }) {
  const { cls, Icon } = map[tone];
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("flex gap-3 rounded-lg border px-3.5 py-3 text-sm animate-fade-in", cls, className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 space-y-0.5">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className="text-ink-2 [&_a]:font-medium [&_a]:underline">{children}</div> : null}
      </div>
    </div>
  );
}
