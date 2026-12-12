import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isExpectedAttendee } from "@/lib/events";
import type { AttendanceStatus, EventRow } from "@/lib/types";

export type AttendanceRecord = {
  event: Pick<EventRow, "id" | "title" | "starts_at" | "ends_at" | "committee_id" | "event_type">;
  person: { id: string; first_name: string; last_name: string; class_name: string; committee_id: number | null };
  status: AttendanceStatus;
  note: string;
  marked_by: string | null;
  marked_at: string | null;
};

/**
 * Detalūs lankomumo įrašai: kiekvienas praėjęs susirinkimas × kiekvienas
 * narys, kuris jame turėjo dalyvauti (nepažymėti – „Nežymėta“). Viskas
 * skaitoma per RLS, todėl naudotojas gauna tik tai, ką gali matyti.
 */
export async function attendanceRecords(opts: { fromUtc: string; toUtc: string; committee?: number | null; profile?: string | null; limitEvents?: number }) {
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  let pq = supabase.from("profiles").select("id, first_name, last_name, class_name, committee_id, role, status").eq("status", "active");
  if (opts.committee) pq = pq.eq("committee_id", opts.committee);
  if (opts.profile) pq = pq.eq("id", opts.profile);
  const { data: people } = await pq.order("last_name").order("first_name");
  const persons = (people ?? []).filter((p) => p.role !== "admin" || p.committee_id !== null);
  if (!persons.length) return [];

  let eq = supabase
    .from("events")
    .select("id, title, starts_at, ends_at, committee_id, event_type")
    .eq("track_attendance", true)
    .gte("starts_at", opts.fromUtc)
    .lt("starts_at", opts.toUtc)
    .lte("starts_at", nowIso);
  const committees = [...new Set(persons.map((p) => p.committee_id).filter((c): c is number => c !== null))];
  eq = committees.length ? eq.or(`committee_id.is.null,committee_id.in.(${committees.join(",")})`) : eq.is("committee_id", null);
  const { data: events } = await eq.order("starts_at", { ascending: false }).limit(opts.limitEvents ?? 1000);
  if (!events?.length) return [];

  const att: { event_id: string; profile_id: string; status: AttendanceStatus; note: string; marked_by: string | null; marked_at: string }[] = [];
  // Užklausos dalimis, kad URL neperžengtų ribų
  for (let i = 0; i < events.length; i += 150) {
    let aq = supabase.from("attendance").select("event_id, profile_id, status, note, marked_by, marked_at").in("event_id", events.slice(i, i + 150).map((e) => e.id));
    if (opts.profile) aq = aq.eq("profile_id", opts.profile);
    const { data } = await aq;
    att.push(...(data ?? []));
  }
  const byKey = new Map(att.map((a) => [`${a.event_id}:${a.profile_id}`, a]));

  const out: AttendanceRecord[] = [];
  for (const e of events) {
    for (const p of persons) {
      if (!isExpectedAttendee(e.committee_id, p)) continue;
      const a = byKey.get(`${e.id}:${p.id}`);
      out.push({
        event: e,
        person: { id: p.id, first_name: p.first_name, last_name: p.last_name, class_name: p.class_name, committee_id: p.committee_id },
        status: a?.status ?? "unmarked",
        note: a?.note ?? "",
        marked_by: a?.marked_by ?? null,
        marked_at: a?.marked_at ?? null,
      });
    }
  }
  return out;
}
