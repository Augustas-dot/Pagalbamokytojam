import type { AccountStatus, RequestPriority, RequestStatus } from "@/lib/types";

export type Tone = "neutral" | "info" | "accent" | "warning" | "success" | "danger" | "muted" | "violet";

export const STATUS_ORDER: RequestStatus[] = [
  "new",
  "reviewing",
  "needs_info",
  "approved",
  "in_progress",
  "awaiting_teacher",
  "ready_for_review",
  "completed",
  "cancelled",
];

export const STATUS_META: Record<
  RequestStatus,
  { label: string; description: string; tone: Tone }
> = {
  new: {
    label: "Nauja",
    description: "Užklausa pateikta ir laukia, kol administratorius ją peržiūrės.",
    tone: "info",
  },
  reviewing: {
    label: "Peržiūrima",
    description: "Administratorius susipažįsta su užduotimi ir pateikta informacija.",
    tone: "violet",
  },
  needs_info: {
    label: "Reikia patikslinimo",
    description: "Reikia papildomos informacijos. Atsakykite žinutėje arba pridėkite failus.",
    tone: "warning",
  },
  approved: {
    label: "Patvirtinta",
    description: "Užduotis priimta vykdyti. Darbas netrukus bus pradėtas.",
    tone: "accent",
  },
  in_progress: {
    label: "Vykdoma",
    description: "Šiuo metu atliekamas darbas.",
    tone: "accent",
  },
  awaiting_teacher: {
    label: "Laukiama jūsų atsakymo",
    description: "Darbui tęsti reikalingas jūsų atsakymas ar sprendimas.",
    tone: "warning",
  },
  ready_for_review: {
    label: "Paruošta peržiūrai",
    description: "Rezultatas įkeltas. Peržiūrėkite jį ir patvirtinkite arba paprašykite pakeitimų.",
    tone: "success",
  },
  completed: {
    label: "Atlikta",
    description: "Darbas užbaigtas. Rezultatus galite atsisiųsti bet kada.",
    tone: "success",
  },
  cancelled: {
    label: "Atšaukta",
    description: "Užklausa atšaukta ir nebebus vykdoma.",
    tone: "muted",
  },
};

/** Administratoriaus aplinkoje „awaiting_teacher“ rodomas trečiuoju asmeniu. */
export function statusLabel(status: RequestStatus, audience: "teacher" | "admin" = "teacher") {
  if (audience === "admin" && status === "awaiting_teacher") return "Laukiama mokytojo atsakymo";
  return STATUS_META[status].label;
}

/** Būsenos, kurios laikomos „aktyviomis“ (darbas dar nebaigtas). */
export const OPEN_STATUSES: RequestStatus[] = [
  "new",
  "reviewing",
  "needs_info",
  "approved",
  "in_progress",
  "awaiting_teacher",
  "ready_for_review",
];

export const WAITING_TEACHER_STATUSES: RequestStatus[] = ["needs_info", "awaiting_teacher"];
export const IN_PROGRESS_STATUSES: RequestStatus[] = ["reviewing", "approved", "in_progress"];

export const PRIORITY_META: Record<RequestPriority, { label: string; tone: Tone; rank: number }> = {
  low: { label: "Žemas", tone: "muted", rank: 0 },
  normal: { label: "Įprastas", tone: "neutral", rank: 1 },
  high: { label: "Aukštas", tone: "warning", rank: 2 },
  urgent: { label: "Skubus", tone: "danger", rank: 3 },
};

export const ACCOUNT_STATUS_META: Record<AccountStatus, { label: string; tone: Tone }> = {
  active: { label: "Aktyvi", tone: "success" },
  pending: { label: "Laukia patvirtinimo", tone: "warning" },
  suspended: { label: "Apribota", tone: "danger" },
};
