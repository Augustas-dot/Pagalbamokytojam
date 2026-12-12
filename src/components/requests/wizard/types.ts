import type { z } from "zod";
import type {
  computerDetailsSchema,
  documentsDetailsSchema,
  eventDetailsSchema,
  musicDetailsSchema,
  otherDetailsSchema,
  softwareDetailsSchema,
} from "@/lib/requests/schemas";
import type { RequestCategory } from "@/lib/types";
import type { UploadItem } from "@/components/files/file-uploader";

export type MusicDraft = z.input<typeof musicDetailsSchema>;
export type EventDraft = Partial<z.input<typeof eventDetailsSchema>>;
export type ComputerDraft = Partial<z.input<typeof computerDetailsSchema>>;
export type SoftwareDraft = Partial<z.input<typeof softwareDetailsSchema>>;
export type DocumentsDraft = Partial<z.input<typeof documentsDetailsSchema>>;
export type OtherDraft = Partial<z.input<typeof otherDetailsSchema>>;

export type DetailsDrafts = {
  music: MusicDraft;
  event: EventDraft;
  computer: ComputerDraft;
  software: SoftwareDraft;
  documents: DocumentsDraft;
  other: OtherDraft;
};

export type CommonDraft = {
  title: string;
  description: string;
  due_date: string;
  urgent: boolean;
};

export type LinkDraft = { id: string; url: string; label: string };

export type WizardDraft = {
  version: 1;
  step: number;
  category: RequestCategory | null;
  common: CommonDraft;
  details: DetailsDrafts;
  files: UploadItem[];
  links: LinkDraft[];
  savedAt?: string;
};

export type ErrorMap = Record<string, string[] | undefined>;

export function firstError(errors: ErrorMap, path: string) {
  return errors[path]?.[0];
}

export function emptyDraft(category: RequestCategory | null = null): WizardDraft {
  return {
    version: 1,
    step: category ? 1 : 0,
    category,
    common: { title: "", description: "", due_date: "", urgent: false },
    details: {
      music: {
        purpose: "",
        event_name: "",
        work_types: [],
        trim: { actions: [], start: "", end: "", fade: "unsure", notes: "" },
        merge: { actions: [], order_notes: "", smooth: "unsure", transition: "unsure", play_full: "yes", notes: "" },
        vocal: { strength: 50, notes: "" },
        audio: { actions: [], notes: "" },
        format: { other: "" },
        other_text: "",
        output: { format: "mp3", format_other: "", quality: "high", versions: "single", keep_original: false, requirements: "" },
      },
      event: { services: [], during: [], attendees: null },
      computer: { device_type: "laptop", os: "windows", urgency: "not_urgent", support_mode: "either" },
      software: { apps: [], support_mode: "either" },
      documents: { task_types: [], output_format: "any" },
      other: { support_mode: "either" },
    },
    files: [],
    links: [],
  };
}

/** Sąrašo reikšmės perjungimas (žymimiesiems langeliams). */
export function toggle<T extends string>(list: readonly T[] | undefined, value: T, on: boolean): T[] {
  const set = new Set(list ?? []);
  if (on) set.add(value);
  else set.delete(value);
  return [...set];
}
