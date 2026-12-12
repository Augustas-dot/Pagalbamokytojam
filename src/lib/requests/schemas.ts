import { z } from "zod";
import { todayInVilnius } from "@/lib/format";
import {
  AUDIO_ACTIONS,
  AUDIO_FORMATS,
  DEVICE_TYPES,
  DOCUMENT_OUTPUT_FORMATS,
  DOCUMENT_TASKS,
  EVENT_DURING,
  EVENT_SERVICES,
  EVENT_TYPES,
  FADE_OPTIONS,
  MERGE_ACTIONS,
  MUSIC_WORK_TYPES,
  OPERATING_SYSTEMS,
  OUTPUT_FORMATS,
  OUTPUT_QUALITY,
  OUTPUT_VERSIONS,
  PLAY_FULL,
  PROBLEM_TYPES,
  SOFTWARE_APPS,
  SOFTWARE_HELP_TYPES,
  SUPPORT_MODES,
  TRANSITION_EFFECTS,
  TRIM_ACTIONS,
  URGENCY,
  VOCAL_MODES,
  YES_NO_UNSURE,
} from "./options";

/**
 * Užklausų validacijos schemos. Naudojamos naršyklėje (žingsnių patikrai)
 * ir serveryje (galutinei patikrai prieš įrašant į duomenų bazę).
 */

const text = (max: number) => z.string().trim().max(max, `Ne daugiau kaip ${max} simbolių`).default("");

export const MMSS_RE = /^\d{1,3}:[0-5]\d$/;
const mmss = z
  .string()
  .trim()
  .refine((v) => v === "" || MMSS_RE.test(v), "Nurodykite laiką formatu MM:SS, pvz., 01:25")
  .default("");

export function mmssToSeconds(v: string) {
  if (!MMSS_RE.test(v)) return null;
  const [m, s] = v.split(":").map(Number);
  return m * 60 + s;
}

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Neteisinga data");

const futureDate = isoDate.refine((v) => v >= todayInVilnius(), "Data negali būti praeityje");

const optionalFutureDate = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Neteisinga data")
  .refine((v) => v === "" || v >= todayInVilnius(), "Terminas negali būti praeityje")
  .default("");

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Nurodykite laiką, pvz., 14:30");

// ---------------------------------------------------------------------------
// Failai ir nuorodos
// ---------------------------------------------------------------------------
export const stagedFileSchema = z.object({
  path: z.string().min(1).max(400),
  name: z.string().min(1).max(255),
  size: z.number().int().nonnegative(),
  type: z.string().max(120),
});
export type StagedFile = z.infer<typeof stagedFileSchema>;

export const linkSchema = z.object({
  url: z
    .string()
    .trim()
    .max(2000, "Nuoroda per ilga")
    .refine((v) => {
      try {
        const u = new URL(v);
        return (u.protocol === "https:" || u.protocol === "http:") && !/\s/.test(v);
      } catch {
        return false;
      }
    }, "Įveskite tikslią nuorodą, prasidedančią https://"),
  label: text(200),
});
export type LinkInput = z.infer<typeof linkSchema>;

// ---------------------------------------------------------------------------
// Kategorijų detalės
// ---------------------------------------------------------------------------
export const musicDetailsSchema = z
  .object({
    purpose: text(300),
    event_name: text(200),
    work_types: z.array(z.enum(MUSIC_WORK_TYPES.values)).min(1, "Pasirinkite bent vieną darbo tipą"),
    trim: z
      .object({
        actions: z.array(z.enum(TRIM_ACTIONS.values)).default([]),
        start: mmss,
        end: mmss,
        fade: z.enum(FADE_OPTIONS.values).default("unsure"),
        notes: text(2000),
      })
      .default({ actions: [], start: "", end: "", fade: "unsure", notes: "" }),
    merge: z
      .object({
        actions: z.array(z.enum(MERGE_ACTIONS.values)).default([]),
        order_notes: text(2000),
        smooth: z.enum(YES_NO_UNSURE.values).default("unsure"),
        transition: z.enum(TRANSITION_EFFECTS.values).default("unsure"),
        play_full: z.enum(PLAY_FULL.values).default("yes"),
        notes: text(2000),
      })
      .default({ actions: [], order_notes: "", smooth: "unsure", transition: "unsure", play_full: "yes", notes: "" }),
    vocal: z
      .object({
        mode: z.enum(VOCAL_MODES.values).optional(),
        strength: z.number().int().min(0).max(100).default(50),
        notes: text(2000),
      })
      .default({ strength: 50, notes: "" }),
    audio: z
      .object({
        actions: z.array(z.enum(AUDIO_ACTIONS.values)).default([]),
        notes: text(2000),
      })
      .default({ actions: [], notes: "" }),
    format: z
      .object({
        target: z.enum(AUDIO_FORMATS.values).optional(),
        other: text(100),
      })
      .default({ other: "" }),
    other_text: text(3000),
    output: z
      .object({
        format: z.enum(OUTPUT_FORMATS.values).default("mp3"),
        format_other: text(100),
        quality: z.enum(OUTPUT_QUALITY.values).default("high"),
        versions: z.enum(OUTPUT_VERSIONS.values).default("single"),
        keep_original: z.boolean().default(false),
        requirements: text(2000),
      })
      .default({ format: "mp3", format_other: "", quality: "high", versions: "single", keep_original: false, requirements: "" }),
  })
  .superRefine((d, ctx) => {
    const has = (t: (typeof MUSIC_WORK_TYPES.values)[number]) => d.work_types.includes(t);
    if (has("trim")) {
      if (d.trim.actions.length === 0) {
        ctx.addIssue({ code: "custom", path: ["trim", "actions"], message: "Pasirinkite, ką reikia padaryti su muzika" });
      }
      const s = mmssToSeconds(d.trim.start);
      const e = mmssToSeconds(d.trim.end);
      if (s !== null && e !== null && e <= s) {
        ctx.addIssue({ code: "custom", path: ["trim", "end"], message: "Pabaiga turi būti vėliau nei pradžia" });
      }
    }
    if (has("merge") && d.merge.actions.length === 0) {
      ctx.addIssue({ code: "custom", path: ["merge", "actions"], message: "Pasirinkite sujungimo būdą" });
    }
    if (has("vocal") && !d.vocal.mode) {
      ctx.addIssue({ code: "custom", path: ["vocal", "mode"], message: "Pasirinkite, ką daryti su vokalu" });
    }
    if (has("audio") && d.audio.actions.length === 0) {
      ctx.addIssue({ code: "custom", path: ["audio", "actions"], message: "Pasirinkite bent vieną veiksmą" });
    }
    if (has("format")) {
      if (!d.format.target) {
        ctx.addIssue({ code: "custom", path: ["format", "target"], message: "Pasirinkite formatą" });
      } else if (d.format.target === "other" && !d.format.other) {
        ctx.addIssue({ code: "custom", path: ["format", "other"], message: "Įrašykite norimą formatą" });
      }
    }
    if (has("other") && d.other_text.length < 5) {
      ctx.addIssue({ code: "custom", path: ["other_text"], message: "Trumpai aprašykite, ko reikia" });
    }
    if (d.output.format === "other" && !d.output.format_other) {
      ctx.addIssue({ code: "custom", path: ["output", "format_other"], message: "Įrašykite norimą formatą" });
    }
  });

export const eventDetailsSchema = z
  .object({
    event_date: futureDate,
    start_time: hhmm,
    end_time: z
      .string()
      .refine((v) => v === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(v), "Nurodykite laiką, pvz., 16:00")
      .default(""),
    location: z.string().trim().min(2, "Nurodykite renginio vietą").max(300),
    event_type: z.enum(EVENT_TYPES.values, { error: "Pasirinkite renginio pobūdį" }),
    event_type_other: text(200),
    attendees: z.number().int().min(1).max(100000).nullable().default(null),
    services: z.array(z.enum(EVENT_SERVICES.values)).min(1, "Pasirinkite, kokios pagalbos reikės"),
    during: z.array(z.enum(EVENT_DURING.values)).default([]),
    during_other: text(500),
    contact_name: text(120),
    contact_phone: z
      .string()
      .trim()
      .refine((v) => v === "" || /^[+\d][\d\s()-]{5,20}$/.test(v), "Neteisingas telefono numeris")
      .default(""),
  })
  .superRefine((d, ctx) => {
    if (d.end_time && d.end_time <= d.start_time) {
      ctx.addIssue({ code: "custom", path: ["end_time"], message: "Pabaiga turi būti vėliau nei pradžia" });
    }
    if (d.event_type === "other" && !d.event_type_other) {
      ctx.addIssue({ code: "custom", path: ["event_type_other"], message: "Trumpai nurodykite renginio pobūdį" });
    }
  });

export const computerDetailsSchema = z.object({
  problem_type: z.enum(PROBLEM_TYPES.values, { error: "Pasirinkite problemos tipą" }),
  device_type: z.enum(DEVICE_TYPES.values).default("other"),
  os: z.enum(OPERATING_SYSTEMS.values).default("unknown"),
  app_name: text(200),
  location: text(200),
  started_when: text(300),
  tried: text(2000),
  urgency: z.enum(URGENCY.values).default("not_urgent"),
  support_mode: z.enum(SUPPORT_MODES.values).default("either"),
});

export const softwareDetailsSchema = z
  .object({
    apps: z.array(z.enum(SOFTWARE_APPS.values)).min(1, "Pasirinkite programą"),
    app_other: text(200),
    help_type: z.enum(SOFTWARE_HELP_TYPES.values, { error: "Pasirinkite, kokios pagalbos reikia" }),
    support_mode: z.enum(SUPPORT_MODES.values).default("either"),
  })
  .superRefine((d, ctx) => {
    if (d.apps.includes("other") && !d.app_other) {
      ctx.addIssue({ code: "custom", path: ["app_other"], message: "Įrašykite programos pavadinimą" });
    }
  });

export const documentsDetailsSchema = z
  .object({
    task_types: z.array(z.enum(DOCUMENT_TASKS.values)).min(1, "Pasirinkite bent vieną darbo tipą"),
    desired_result: z.string().trim().min(5, "Aprašykite, kokio rezultato tikitės").max(3000),
    output_format: z.enum(DOCUMENT_OUTPUT_FORMATS.values).default("any"),
    format_other: text(100),
  })
  .superRefine((d, ctx) => {
    if (d.output_format === "other" && !d.format_other) {
      ctx.addIssue({ code: "custom", path: ["format_other"], message: "Įrašykite norimą formatą" });
    }
  });

export const otherDetailsSchema = z.object({
  support_mode: z.enum(SUPPORT_MODES.values).default("either"),
});

// ---------------------------------------------------------------------------
// Visa užklausa
// ---------------------------------------------------------------------------
const common = {
  title: z.string().trim().min(3, "Pavadinimas turi būti bent 3 simbolių").max(150, "Pavadinimas per ilgas"),
  description: text(10000),
  due_date: optionalFutureDate,
  urgent: z.boolean().default(false),
  files: z.array(stagedFileSchema).max(30, "Ne daugiau kaip 30 failų").default([]),
  links: z.array(linkSchema).max(20, "Ne daugiau kaip 20 nuorodų").default([]),
};

const requireDescription = (min: number, message: string) =>
  (d: { description: string }, ctx: z.RefinementCtx) => {
    if (d.description.length < min) ctx.addIssue({ code: "custom", path: ["description"], message });
  };

export const requestInputSchema = z.discriminatedUnion("category", [
  z.object({ category: z.literal("music"), ...common, details: musicDetailsSchema }),
  z.object({ category: z.literal("event"), ...common, details: eventDetailsSchema }),
  z
    .object({ category: z.literal("computer"), ...common, details: computerDetailsSchema })
    .superRefine(requireDescription(10, "Aprašykite problemą (bent 10 simbolių)")),
  z
    .object({ category: z.literal("software"), ...common, details: softwareDetailsSchema })
    .superRefine(requireDescription(10, "Aprašykite, ko reikia (bent 10 simbolių)")),
  z.object({ category: z.literal("documents"), ...common, details: documentsDetailsSchema }),
  z
    .object({ category: z.literal("other"), ...common, details: otherDetailsSchema })
    .superRefine(requireDescription(10, "Aprašykite savo poreikį (bent 10 simbolių)")),
]);

export type RequestInput = z.infer<typeof requestInputSchema>;
export type MusicDetails = z.infer<typeof musicDetailsSchema>;
export type EventDetails = z.infer<typeof eventDetailsSchema>;
export type ComputerDetails = z.infer<typeof computerDetailsSchema>;
export type SoftwareDetails = z.infer<typeof softwareDetailsSchema>;
export type DocumentsDetails = z.infer<typeof documentsDetailsSchema>;
export type OtherDetails = z.infer<typeof otherDetailsSchema>;

/** Zod klaidos -> { "details.trim.start": ["..."] } */
export function flattenIssues(error: z.ZodError) {
  const out: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    (out[key] ??= []).push(issue.message);
  }
  return out;
}
