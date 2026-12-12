import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { attendanceScope } from "@/lib/attendance-scope";
import { attendanceRecords } from "@/lib/attendance-records";
import { attendanceSummary } from "@/lib/stats";
import { committeeMap, profileNames } from "@/lib/data";
import { toCsv } from "@/lib/csv";
import { ATTENDANCE_LABEL, EVENT_TYPE_LABEL, ROLE_LABEL } from "@/lib/roles";
import { formatTime, fullName, toDateInput, toTimeInput } from "@/lib/format";
import type { Role } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Lankomumo eksportas CSV formatu (suvestinė arba detalūs įrašai). */
export async function GET(req: NextRequest) {
  const profile = await getCurrentUser();
  if (!profile || profile.status !== "active") return NextResponse.json({ error: "Neprisijungta" }, { status: 401 });

  const sp = Object.fromEntries(req.nextUrl.searchParams);
  const scope = await attendanceScope(profile, sp);
  const kind = sp.kind === "summary" && !scope.personal ? "summary" : "records";
  const committees = await committeeMap();
  const cname = (id: number | null) => (id === null ? "Visa taryba" : (committees.get(id)?.name ?? ""));
  const { period } = scope;

  let csv: string;
  if (kind === "summary") {
    const rows = await attendanceSummary({ fromUtc: period.fromUtc, toUtc: period.toUtc, committee: scope.committee, profile: scope.member });
    csv = toCsv(
      ["Vardas", "Pavardė", "Klasė", "Vaidmuo", "Komitetas", "Susirinkimai", "Dalyvavo", "Vėlavo", "Pateisinta", "Nedalyvavo", "Nežymėta", "Dalyvavimas %"],
      rows.map((r) => [r.first_name, r.last_name, r.class_name, ROLE_LABEL[r.role as Role] ?? r.role, r.committee_id ? cname(r.committee_id) : "", r.meetings, r.present, r.late, r.excused, r.absent, r.unmarked, r.rate ?? ""]),
    );
  } else {
    const records = await attendanceRecords({ fromUtc: period.fromUtc, toUtc: period.toUtc, committee: scope.committee, profile: scope.member, limitEvents: 2000 });
    const markers = await profileNames(records.map((r) => r.marked_by));
    csv = toCsv(
      ["Data", "Laikas", "Susirinkimas", "Tipas", "Auditorija", "Vardas", "Pavardė", "Klasė", "Komitetas", "Būsena", "Pastaba", "Pažymėjo", "Pažymėta"],
      records.map((r) => [
        toDateInput(r.event.starts_at),
        `${formatTime(r.event.starts_at)}–${formatTime(r.event.ends_at)}`,
        r.event.title,
        EVENT_TYPE_LABEL[r.event.event_type],
        cname(r.event.committee_id),
        r.person.first_name,
        r.person.last_name,
        r.person.class_name,
        r.person.committee_id ? cname(r.person.committee_id) : "",
        ATTENDANCE_LABEL[r.status],
        r.note,
        r.marked_by ? fullName(markers.get(r.marked_by)) : "",
        r.marked_at ? `${toDateInput(r.marked_at)} ${toTimeInput(r.marked_at)}` : "",
      ]),
    );
  }

  const name = `lankomumas-${kind === "summary" ? "suvestine" : "irasai"}-${period.from}_${period.to}.csv`;
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
