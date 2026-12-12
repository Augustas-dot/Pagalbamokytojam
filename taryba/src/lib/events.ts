import "server-only";
import type { Committee, Profile } from "@/lib/types";
import { isLeader } from "@/lib/roles";

/** Auditorijų pasirinkimai susirinkimo / pranešimo formai pagal teises. */
export function audienceOptions(profile: Profile, committees: Committee[], opts: { councilLabel?: string } = {}) {
  if (isLeader(profile)) {
    return [{ value: "", label: opts.councilLabel ?? "Visa taryba" }, ...committees.map((c) => ({ value: String(c.id), label: `Komitetas: ${c.name}` }))];
  }
  const own = committees.find((c) => c.id === profile.committee_id);
  return own ? [{ value: String(own.id), label: `Komitetas: ${own.name}` }] : [];
}

/** Ar narys turi dalyvauti susirinkime (atitinka DB funkciją private.is_expected_attendee). */
export function isExpectedAttendee(eventCommittee: number | null, p: Pick<Profile, "role" | "committee_id" | "status">) {
  if (p.status !== "active") return false;
  if (eventCommittee === null) return p.role !== "admin" || p.committee_id !== null;
  return p.committee_id === eventCommittee;
}
