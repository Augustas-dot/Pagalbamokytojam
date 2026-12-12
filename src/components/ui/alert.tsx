import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";

const styles = {
  info: { box: "bg-info-soft border-[#cfe1f3] text-[#1d4f80]", icon: Info },
  success: { box: "bg-success-soft border-[#cbe7d8] text-[#155e3f]", icon: CheckCircle2 },
  warning: { box: "bg-warning-soft border-[#f4dfb8] text-[#7a4805]", icon: AlertTriangle },
  danger: { box: "bg-danger-soft border-[#f5cbd1] text-[#8f1b2a]", icon: XCircle },
} as const;

export function Alert({ tone = "info", title, children, className, action }: { tone?: keyof typeof styles; title?: ReactNode; children?: ReactNode; className?: string; action?: ReactNode }) {
  const s = styles[tone];
  const Icon = s.icon;
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("flex gap-3 rounded-xl border px-4 py-3 text-sm", s.box, className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className={cn("leading-relaxed", title && "mt-0.5 opacity-90")}>{children}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
