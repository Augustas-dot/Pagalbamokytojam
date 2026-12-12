import { CommitteeBadge, Badge } from "@/components/ui/badge";
import type { Committee } from "@/lib/types";

export function Audience({ committeeId, committees }: { committeeId: number | null; committees: Map<number, Committee> }) {
  if (committeeId === null) return <Badge tone="dark">Visa taryba</Badge>;
  const c = committees.get(committeeId);
  return c ? <CommitteeBadge name={c.name} color={c.color} /> : <Badge>Komitetas</Badge>;
}
