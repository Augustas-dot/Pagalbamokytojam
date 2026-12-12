import { Check, Clock, FileCheck2, Minus, X } from "lucide-react";
import type { AttendanceStatus } from "@/lib/types";
import { ATTENDANCE_LABEL } from "@/lib/roles";
import { cn } from "@/lib/cn";

const STYLE: Record<AttendanceStatus, { cls: string; Icon: typeof Check }> = {
  present: { cls: "bg-success-soft text-success", Icon: Check },
  late: { cls: "bg-warning-soft text-warning", Icon: Clock },
  excused: { cls: "bg-info-soft text-info", Icon: FileCheck2 },
  absent: { cls: "bg-danger-soft text-danger", Icon: X },
  unmarked: { cls: "bg-surface-3 text-muted", Icon: Minus },
};

export function StatusChip({ status, className }: { status: AttendanceStatus; className?: string }) {
  const { cls, Icon } = STYLE[status];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap", cls, className)}>
      <Icon className="size-3.5" aria-hidden />
      {ATTENDANCE_LABEL[status]}
    </span>
  );
}

export const STATUS_STYLE = STYLE;
