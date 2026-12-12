import "server-only";
import type { Profile } from "@/lib/types";
import { can, isCoordinator } from "@/lib/roles";
import { resolvePeriod } from "@/lib/stats";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Lankomumo filtrai pagal teises: narys – tik savo duomenys, koordinatorius
 * – tik savo komitetas, vadovybė – laisvai pasirenkami. (RLS tai užtikrina
 * ir duomenų bazėje.)
 */
export async function attendanceScope(profile: Profile, sp: { from?: string; to?: string; committee?: string; member?: string }) {
  const period = await resolvePeriod(sp);
  if (!can.viewStats(profile)) return { period, committee: null, member: profile.id, personal: true as const };
  const committee = isCoordinator(profile) ? profile.committee_id : sp.committee && /^\d{1,4}$/.test(sp.committee) ? Number(sp.committee) : null;
  const member = sp.member && UUID.test(sp.member) ? sp.member : null;
  return { period, committee, member, personal: false as const };
}
