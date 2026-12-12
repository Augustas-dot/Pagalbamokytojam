import { Badge } from "./badge";
import { PRIORITY_META, STATUS_META, statusLabel } from "@/lib/status";
import type { RequestPriority, RequestStatus } from "@/lib/types";

export function StatusBadge({ status, audience = "teacher", size }: { status: RequestStatus; audience?: "teacher" | "admin"; size?: "sm" | "md" }) {
  return (
    <Badge tone={STATUS_META[status].tone} dot size={size}>
      {statusLabel(status, audience)}
    </Badge>
  );
}

export function PriorityBadge({ priority, size }: { priority: RequestPriority; size?: "sm" | "md" }) {
  if (priority === "normal") return null;
  const meta = PRIORITY_META[priority];
  return (
    <Badge tone={meta.tone} size={size}>
      {meta.label} prioritetas
    </Badge>
  );
}
