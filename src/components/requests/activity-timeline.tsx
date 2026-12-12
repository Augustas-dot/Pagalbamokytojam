import { STATUS_META, PRIORITY_META, statusLabel } from "@/lib/status";
import { formatDateTime } from "@/lib/format";
import type { ActivityRow, RequestPriority, RequestStatus } from "@/lib/types";
import { cn } from "@/lib/cn";

function isStatus(v: string | null): v is RequestStatus {
  return Boolean(v && v in STATUS_META);
}

function describe(a: ActivityRow, audience: "teacher" | "admin") {
  switch (a.action) {
    case "created":
      return "Užklausa pateikta";
    case "status_changed":
      return isStatus(a.new_value) ? `Būsena: ${statusLabel(a.new_value, audience)}` : "Pakeista būsena";
    case "priority_changed":
      return `Prioritetas: ${a.new_value && a.new_value in PRIORITY_META ? PRIORITY_META[a.new_value as RequestPriority].label : a.new_value}`;
    case "due_date_changed":
      return a.new_value ? `Terminas pakeistas į ${a.new_value}` : "Terminas pašalintas";
    case "event_date_changed":
      return a.new_value ? `Renginio data pakeista į ${a.new_value}` : "Renginio data pašalinta";
    case "deliverable_uploaded":
      return `Įkeltas rezultatas – ${a.new_value ?? ""}`;
    case "file_added":
      return `Pridėtas failas – ${a.new_value ?? ""}`;
    case "link_added":
      return `Pridėta nuoroda – ${a.new_value ?? ""}`;
    case "revision_requested":
      return "Paprašyta pakeitimų";
    case "note_added":
      return "Pridėta vidinė pastaba";
    default:
      return a.action;
  }
}

/** Užklausos veiksmų istorija: kas, kada ir ką pakeitė. */
export function ActivityTimeline({ items, audience }: { items: (ActivityRow & { actorName: string })[]; audience: "teacher" | "admin" }) {
  if (!items.length) return <p className="text-sm text-muted">Istorijos įrašų nėra.</p>;
  return (
    <ol className="relative space-y-4 border-l border-border pl-5">
      {items.map((a) => {
        const tone = a.action === "status_changed" && isStatus(a.new_value) ? STATUS_META[a.new_value].tone : null;
        return (
          <li key={a.id} className="relative">
            <span
              aria-hidden
              className={cn(
                "absolute top-1.5 -left-[25px] size-2.5 rounded-full ring-4 ring-surface",
                tone === "success" ? "bg-success" : tone === "warning" ? "bg-[#d48a1a]" : tone === "muted" ? "bg-subtle" : a.visibility === "internal" ? "bg-violet" : "bg-accent",
              )}
            />
            <p className="text-sm font-medium break-words text-ink">
              {describe(a, audience)}
              {a.visibility === "internal" ? <span className="ml-1.5 rounded bg-violet-soft px-1.5 py-0.5 text-[0.68rem] font-semibold text-violet">vidinis</span> : null}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {a.actorName} · {formatDateTime(a.created_at)}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
