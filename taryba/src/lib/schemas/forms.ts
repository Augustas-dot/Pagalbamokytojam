import { z } from "zod";
import { classSchema, nameSchema } from "@/lib/auth-schemas";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Neteisingas laikas");

export const eventSchema = z
  .object({
    title: z.string().trim().min(2, "Bent 2 simboliai").max(140, "Ne daugiau kaip 140 simbolių"),
    description: z.string().trim().max(5000, "Per ilgas aprašymas"),
    location: z.string().trim().max(140, "Per ilga vieta"),
    event_type: z.enum(["general_meeting", "committee_meeting", "activity", "training", "other"], { message: "Pasirinkite tipą" }),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pasirinkite datą"),
    start_time: time,
    end_time: time,
    committee: z.string(),
    track_attendance: z.boolean(),
  })
  .refine((v) => v.end_time > v.start_time, { path: ["end_time"], message: "Pabaiga turi būti vėliau nei pradžia" });

export const announcementSchema = z.object({
  title: z.string().trim().min(2, "Bent 2 simboliai").max(160, "Per ilgas pavadinimas"),
  body: z.string().trim().min(1, "Įveskite turinį").max(10000, "Per ilgas tekstas"),
  priority: z.enum(["normal", "important", "critical"]),
  committee: z.string(),
});

export const profileSchema = z.object({ first_name: nameSchema, last_name: nameSchema, class_name: classSchema });

export const memberAdminSchema = z.object({
  id: z.uuid(),
  role: z.enum(["admin", "president", "vice_president", "committee_coordinator", "member"]),
  committee: z.string(),
  status: z.enum(["pending", "active", "inactive", "rejected"]),
});

export const committeeSchema = z.object({
  id: z.coerce.number().int().positive(),
  name: z.string().trim().min(2, "Bent 2 simboliai").max(80),
  description: z.string().trim().max(2000),
});

export const settingsSchema = z.object({
  registration_open: z.boolean(),
  allowed_email_domain: z
    .string()
    .trim()
    .toLowerCase()
    .transform((s) => s.replace(/^@/, ""))
    .refine((s) => s === "" || /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(s), "Pvz. rasos.lt (be @)"),
  school_year_start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pasirinkite datą"),
  attendance_goal: z.coerce.number().int().min(1, "1–100").max(100, "1–100"),
});

/** Komiteto ID iš formos ("" → visa taryba). */
export function parseCommittee(v: string): number | null {
  if (!v) return null;
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
}
