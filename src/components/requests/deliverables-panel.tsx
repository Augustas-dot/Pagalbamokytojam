import { PackageCheck } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileRow } from "@/components/files/file-row";
import type { Deliverable } from "@/lib/types";
import { cn } from "@/lib/cn";

export type DeliverableGroup = { key: string; label: string; isFinal: boolean; version: number; files: Deliverable[] };

/** Rezultatai grupuojami pagal versiją: Final, V3, V2, V1. */
export function groupDeliverables(items: Deliverable[]): DeliverableGroup[] {
  const map = new Map<string, DeliverableGroup>();
  for (const d of items) {
    const key = d.is_final ? `final-${d.version_number}` : `v${d.version_number}`;
    const label = d.is_final ? `Final (V${d.version_number})` : `V${d.version_number}`;
    if (!map.has(key)) map.set(key, { key, label, isFinal: d.is_final, version: d.version_number, files: [] });
    map.get(key)!.files.push(d);
  }
  return [...map.values()].sort((a, b) => b.version - a.version || Number(b.isFinal) - Number(a.isFinal));
}

export function DeliverablesPanel({ deliverables, actions, adminTools, audience }: { deliverables: Deliverable[]; actions?: React.ReactNode; adminTools?: (d: Deliverable) => React.ReactNode; audience: "teacher" | "admin" }) {
  const groups = groupDeliverables(deliverables);
  return (
    <Card className={cn(audience === "teacher" && groups.length > 0 && "border-[#cbe7d8] shadow-[0_0_0_3px_var(--success-soft)]")} id="results">
      <CardHeader
        title="Galutiniai rezultatai"
        description={groups.length ? (audience === "teacher" ? "Atsisiųskite arba perklausykite atliktą darbą." : "Mokytojui matomi rezultatai. Ankstesnės versijos išsaugomos.") : undefined}
        icon={<PackageCheck className="size-5 text-success" />}
      />
      <CardBody className="space-y-6">
        {groups.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border-strong px-4 py-5 text-sm text-muted">
            {audience === "teacher" ? "Rezultatai bus rodomi čia, kai tik administratorius juos įkels." : "Rezultatų dar neįkelta."}
          </p>
        ) : (
          groups.map((g, i) => (
            <section key={g.key} aria-label={`Versija ${g.label}`}>
              <div className="mb-2.5 flex items-center gap-2">
                <Badge tone={g.isFinal ? "success" : "accent"}>{g.label}</Badge>
                {i === 0 ? <span className="text-xs font-medium text-muted">Naujausia versija</span> : <span className="text-xs text-subtle">Ankstesnė versija</span>}
              </div>
              <ul className="space-y-2">
                {g.files.map((d) => (
                  <li key={d.id} className="space-y-2">
                    <FileRow kind="deliverable" file={d} />
                    {adminTools ? adminTools(d) : null}
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
        {actions}
      </CardBody>
    </Card>
  );
}
