import "server-only";
import { createClient } from "@/lib/supabase/server";
import { attendanceRate } from "@/lib/roles";
import { isValidDate, todayVilnius, vilniusToUtc } from "@/lib/format";
import { getSettings } from "@/lib/data";

export type SummaryRow = {
  profile_id: string;
  first_name: string;
  last_name: string;
  class_name: string;
  role: string;
  committee_id: number | null;
  meetings: number;
  present: number;
  absent: number;
  excused: number;
  late: number;
  unmarked: number;
  rate: number | null;
};

export type Totals = { meetings: number; present: number; absent: number; excused: number; late: number; unmarked: number; rate: number | null };

/** Laikotarpis iš URL parametrų (numatytasis – nuo mokslo metų pradžios iki šiandien). */
export async function resolvePeriod(params: { from?: string; to?: string }) {
  const settings = await getSettings();
  const from = isValidDate(params.from) ? params.from : (settings?.school_year_start ?? `${new Date().getFullYear()}-09-01`);
  const to = isValidDate(params.to) ? params.to : todayVilnius();
  // „iki“ imtinai – iki kitos dienos pradžios
  const toExclusive = new Date(vilniusToUtc(to).getTime() + 86400000);
  return { from, to, fromUtc: vilniusToUtc(from).toISOString(), toUtc: toExclusive.toISOString(), goal: settings?.attendance_goal ?? 80 };
}

export async function attendanceSummary(opts: { fromUtc: string; toUtc: string; committee?: number | null; profile?: string | null }) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("attendance_summary", {
    p_from: opts.fromUtc,
    p_to: opts.toUtc,
    ...(opts.committee ? { p_committee: opts.committee } : {}),
    ...(opts.profile ? { p_profile: opts.profile } : {}),
  });
  if (error) console.error("attendance_summary", error.message);
  const rows: SummaryRow[] = (data ?? []).map((r) => {
    const marked = r.present + r.absent + r.excused + r.late;
    return { ...r, unmarked: Math.max(0, r.meetings - marked), rate: attendanceRate(r) };
  });
  return rows;
}

export function totalsOf(rows: SummaryRow[]): Totals {
  const t = rows.reduce(
    (a, r) => ({ meetings: a.meetings + r.meetings, present: a.present + r.present, absent: a.absent + r.absent, excused: a.excused + r.excused, late: a.late + r.late, unmarked: a.unmarked + r.unmarked }),
    { meetings: 0, present: 0, absent: 0, excused: 0, late: 0, unmarked: 0 },
  );
  return { ...t, rate: attendanceRate(t) };
}

export async function attendanceMonthly(opts: { fromUtc: string; toUtc: string; committee?: number | null; profile?: string | null }) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("attendance_monthly", {
    p_from: opts.fromUtc,
    p_to: opts.toUtc,
    ...(opts.committee ? { p_committee: opts.committee } : {}),
    ...(opts.profile ? { p_profile: opts.profile } : {}),
  });
  return (data ?? []).map((m) => ({ ...m, rate: attendanceRate(m) }));
}

export async function eventCounts(ids: string[]) {
  if (!ids.length) return new Map<string, { expected: number; marked: number; present: number; absent: number; excused: number; late: number }>();
  const supabase = await createClient();
  const { data } = await supabase.rpc("event_attendance_counts", { p_events: ids });
  return new Map((data ?? []).map((c) => [c.event_id, c]));
}
