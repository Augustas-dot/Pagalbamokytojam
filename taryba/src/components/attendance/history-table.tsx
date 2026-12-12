import Link from "next/link";
import type { AttendanceRecord } from "@/lib/attendance-records";
import type { Committee } from "@/lib/types";
import { formatShortDate, formatTime } from "@/lib/format";
import { StatusChip } from "./status-chip";
import { Audience } from "@/components/meetings/audience";

/** Vieno nario lankomumo istorija. */
export function HistoryTable({ records, committees }: { records: AttendanceRecord[]; committees: Map<number, Committee> }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="border-b border-border bg-surface-2 text-left text-xs font-medium text-muted">
            <th className="px-5 py-2.5 font-medium">Data</th>
            <th className="px-3 py-2.5 font-medium">Susirinkimas</th>
            <th className="px-3 py-2.5 font-medium">Auditorija</th>
            <th className="px-5 py-2.5 font-medium">Būsena</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {records.map((r) => (
            <tr key={`${r.event.id}:${r.person.id}`} className="hover:bg-surface-2">
              <td className="px-5 py-2.5 whitespace-nowrap text-ink-2 tabular-nums">
                {formatShortDate(r.event.starts_at)} <span className="text-muted">{formatTime(r.event.starts_at)}</span>
              </td>
              <td className="px-3 py-2.5">
                <Link href={`/meetings/${r.event.id}`} className="font-medium text-ink hover:text-accent">
                  {r.event.title}
                </Link>
                {r.note ? <p className="text-xs text-muted">{r.note}</p> : null}
              </td>
              <td className="px-3 py-2.5">
                <Audience committeeId={r.event.committee_id} committees={committees} />
              </td>
              <td className="px-5 py-2.5">
                <StatusChip status={r.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
