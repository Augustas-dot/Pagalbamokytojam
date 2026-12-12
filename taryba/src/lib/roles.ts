import type { AccountStatus, AttendanceStatus, EventType, Priority, Profile, Role } from "@/lib/types";

/**
 * Vaidmenys ir teisės. Tai – sąsajos lygmuo (ką rodyti). Tikrosios teisės
 * užtikrinamos duomenų bazėje (RLS, security definer funkcijos) ir
 * pakartotinai tikrinamos serverio veiksmuose.
 */
export const ROLE_LABEL: Record<Role, string> = {
  admin: "Administratorius",
  president: "Prezidentė",
  vice_president: "Viceprezidentas",
  committee_coordinator: "Komiteto koordinatorius",
  member: "Tarybos narys",
};

export const ROLE_ORDER: Role[] = ["admin", "president", "vice_president", "committee_coordinator", "member"];

export const ROLE_DESCRIPTION: Record<Role, string[]> = {
  admin: [
    "Visi sistemos valdymo įgaliojimai",
    "Narių patvirtinimas ir atmetimas",
    "Komitetų ir vaidmenų valdymas",
    "Visų susirinkimų ir lankomumo administravimas",
    "Sistemos nustatymai ir veiksmų istorija",
  ],
  president: [
    "Visų komitetų ir narių peržiūra",
    "Visų komitetų lankomumo žymėjimas",
    "Susirinkimų kūrimas ir valdymas",
    "Pranešimų skelbimas visai tarybai",
    "Bendros statistikos peržiūra",
  ],
  vice_president: [
    "Tokios pačios lankomumo valdymo teisės kaip prezidentės",
    "Visų komitetų peržiūra",
    "Susirinkimų kūrimas ir valdymas",
    "Bendros statistikos peržiūra",
  ],
  committee_coordinator: [
    "Savo komiteto narių peržiūra",
    "Savo komiteto lankomumo žymėjimas",
    "Savo komiteto statistikos peržiūra",
    "Savo komiteto susirinkimų ir pranešimų administravimas",
  ],
  member: [
    "Vidinės informacijos ir pranešimų peržiūra",
    "Savo komiteto peržiūra",
    "Susirinkimų peržiūra",
    "Asmeninės lankomumo istorijos peržiūra",
  ],
};

export const STATUS_LABEL: Record<AccountStatus, string> = {
  pending: "Laukia patvirtinimo",
  active: "Aktyvus",
  inactive: "Neaktyvus",
  rejected: "Atmesta",
};

export const ATTENDANCE_LABEL: Record<AttendanceStatus, string> = {
  present: "Dalyvavo",
  absent: "Nedalyvavo",
  excused: "Pateisinta",
  late: "Vėlavo",
  unmarked: "Nežymėta",
};

export const ATTENDANCE_ORDER: AttendanceStatus[] = ["present", "late", "excused", "absent", "unmarked"];

export const EVENT_TYPE_LABEL: Record<EventType, string> = {
  general_meeting: "Visuotinis susirinkimas",
  committee_meeting: "Komiteto susirinkimas",
  activity: "Veikla / renginys",
  training: "Mokymai",
  other: "Kita",
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  normal: "Įprastas",
  important: "Svarbus",
  critical: "Administracijos pranešimas",
};

type Actor = Pick<Profile, "role" | "committee_id">;

export const isLeader = (p: Actor) => p.role === "admin" || p.role === "president" || p.role === "vice_president";
export const isAdmin = (p: Actor) => p.role === "admin";
export const isCoordinator = (p: Actor) => p.role === "committee_coordinator";

export const can = {
  viewAllCommittees: (p: Actor) => isLeader(p),
  viewMembers: (p: Actor) => p.role !== "member",
  createEvents: (p: Actor) => isLeader(p) || (isCoordinator(p) && p.committee_id !== null),
  manageEvent: (p: Actor, committeeId: number | null) =>
    isLeader(p) || (isCoordinator(p) && committeeId !== null && committeeId === p.committee_id),
  markAttendance: (p: Actor, eventCommitteeId: number | null) =>
    isLeader(p) || (isCoordinator(p) && (eventCommitteeId === null || eventCommitteeId === p.committee_id)),
  /** Ar galima žymėti konkretaus nario lankomumą. */
  markMember: (p: Actor, memberCommitteeId: number | null) =>
    isLeader(p) || (isCoordinator(p) && memberCommitteeId !== null && memberCommitteeId === p.committee_id),
  viewStats: (p: Actor) => p.role !== "member",
  postAnnouncements: (p: Actor) => isLeader(p) || (isCoordinator(p) && p.committee_id !== null),
  postToCouncil: (p: Actor) => isLeader(p),
  postCritical: (p: Actor) => isLeader(p),
  manageAnnouncement: (p: Actor & { id: string }, a: { author_id: string | null; committee_id: number | null }) =>
    isLeader(p) || (isCoordinator(p) && a.author_id === p.id && a.committee_id !== null && a.committee_id === p.committee_id),
  admin: (p: Actor) => isAdmin(p),
};

/** Dalyvavimo procentas: (dalyvavo + vėlavo) / (dalyvavo + vėlavo + nedalyvavo). Pateisinti neįskaičiuojami. */
export function attendanceRate(s: { present: number; late: number; absent: number }) {
  const denominator = s.present + s.late + s.absent;
  if (denominator === 0) return null;
  return Math.round(((s.present + s.late) / denominator) * 100);
}
