import type { ActivityLog } from "@/lib/types";
import { ACTION_LABEL } from "@/lib/activity";
import { formatDateTime } from "@/lib/format";

/** Veiksmų istorijos įrašai. */
export function ActivityList({ logs, names }: { logs: ActivityLog[]; names: Map<string, { first_name: string; last_name: string }> }) {
  return (
    <ul className="divide-y divide-border">
      {logs.map((l) => {
        const actor = l.actor_id ? names.get(l.actor_id) : undefined;
        return (
          <li key={l.id} className="flex gap-3 px-5 py-3 text-sm">
            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-accent/60" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-ink">
                <span className="font-medium">{ACTION_LABEL[l.action] ?? l.action}</span>
                {l.summary ? <span className="text-ink-2"> — {l.summary}</span> : null}
              </p>
              <p className="mt-0.5 text-xs text-muted">
                {actor ? `${actor.first_name} ${actor.last_name}` : l.actor_id ? "Pašalintas naudotojas" : "Sistema"} · {formatDateTime(l.created_at)}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
