import type { Json } from "@/lib/supabase/database.types";
import type { RequestCategory } from "@/lib/types";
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
  VOCAL_MODES_WITH_STRENGTH,
  YES_NO_UNSURE,
  describeVocalStrength,
} from "./options";

/**
 * Paverčia užklausos form_data į žmogui suprantamą suvestinę
 * (naudojama peržiūros žingsnyje ir užklausos puslapyje).
 * Duomenys skaitomi atsargiai – seni ar nepilni įrašai neturi „nulaužti“ puslapio.
 */

export type SummaryItem = { label: string; value: string; emphasis?: boolean };
export type SummarySection = { title: string; items: SummaryItem[] };

type Obj = Record<string, Json | undefined>;

function obj(v: Json | undefined): Obj {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {};
}
function str(v: Json | undefined): string {
  return typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";
}
function arr(v: Json | undefined): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}
function label<T extends string>(labels: Record<T, string>, v: Json | undefined) {
  const s = str(v);
  return s && s in labels ? labels[s as T] : s;
}
function labelList<T extends string>(labels: Record<T, string>, v: Json | undefined) {
  return arr(v)
    .map((x) => (x in labels ? labels[x as T] : x))
    .join(", ");
}

function push(items: SummaryItem[], label: string, value: string, emphasis = false) {
  if (value) items.push({ label, value, emphasis });
}

function section(title: string, items: SummaryItem[]): SummarySection[] {
  return items.length ? [{ title, items }] : [];
}

export function describeFormData(category: RequestCategory, formData: Json): SummarySection[] {
  const d = obj(formData);
  switch (category) {
    case "music":
      return describeMusic(d);
    case "event":
      return describeEvent(d);
    case "computer": {
      const items: SummaryItem[] = [];
      push(items, "Problemos tipas", label(PROBLEM_TYPES.labels, d.problem_type), true);
      push(items, "Įrenginys", label(DEVICE_TYPES.labels, d.device_type));
      push(items, "Operacinė sistema", label(OPERATING_SYSTEMS.labels, d.os));
      push(items, "Programa", str(d.app_name));
      push(items, "Vieta (kabinetas)", str(d.location));
      push(items, "Kada prasidėjo", str(d.started_when));
      push(items, "Ką jau bandyta daryti", str(d.tried));
      push(items, "Skubumas", label(URGENCY.labels, d.urgency));
      push(items, "Pagalbos būdas", label(SUPPORT_MODES.labels, d.support_mode));
      return section("Techninė informacija", items);
    }
    case "software": {
      const items: SummaryItem[] = [];
      const apps = labelList(SOFTWARE_APPS.labels, d.apps);
      push(items, "Programos", [apps, str(d.app_other)].filter(Boolean).join(" – "), true);
      push(items, "Pagalbos tipas", label(SOFTWARE_HELP_TYPES.labels, d.help_type));
      push(items, "Pagalbos būdas", label(SUPPORT_MODES.labels, d.support_mode));
      return section("Programos", items);
    }
    case "documents": {
      const items: SummaryItem[] = [];
      push(items, "Darbo tipas", labelList(DOCUMENT_TASKS.labels, d.task_types), true);
      push(items, "Norimas rezultatas", str(d.desired_result));
      const fmt = label(DOCUMENT_OUTPUT_FORMATS.labels, d.output_format);
      push(items, "Galutinis formatas", d.output_format === "other" ? str(d.format_other) : fmt);
      return section("Darbo informacija", items);
    }
    case "other": {
      const items: SummaryItem[] = [];
      push(items, "Pagalbos būdas", label(SUPPORT_MODES.labels, d.support_mode));
      return section("Papildoma informacija", items);
    }
  }
}

function describeMusic(d: Obj): SummarySection[] {
  const sections: SummarySection[] = [];
  const types = arr(d.work_types);

  const general: SummaryItem[] = [];
  push(general, "Darbo tipai", labelList(MUSIC_WORK_TYPES.labels, d.work_types), true);
  push(general, "Kam reikalinga muzika", str(d.purpose));
  push(general, "Renginys ar veikla", str(d.event_name));
  sections.push(...section("Bendra informacija", general));

  if (types.includes("trim")) {
    const t = obj(d.trim);
    const items: SummaryItem[] = [];
    push(items, "Veiksmai", labelList(TRIM_ACTIONS.labels, t.actions), true);
    const start = str(t.start);
    const end = str(t.end);
    if (start || end) push(items, "Fragmentas", `${start || "pradžios"} – ${end || "pabaigos"}`, true);
    push(items, "Užbaigimo efektas", label(FADE_OPTIONS.labels, t.fade));
    push(items, "Paaiškinimai", str(t.notes));
    sections.push(...section("Muzikos karpymas", items));
  }

  if (types.includes("merge")) {
    const m = obj(d.merge);
    const items: SummaryItem[] = [];
    push(items, "Veiksmai", labelList(MERGE_ACTIONS.labels, m.actions), true);
    push(items, "Dainų tvarka", str(m.order_notes));
    push(items, "Sklandus perėjimas", label(YES_NO_UNSURE.labels, m.smooth));
    push(items, "Perėjimo efektas", label(TRANSITION_EFFECTS.labels, m.transition));
    push(items, "Ar dainos groja iki galo", label(PLAY_FULL.labels, m.play_full));
    push(items, "Kita informacija", str(m.notes));
    sections.push(...section("Muzikos sujungimas", items));
  }

  if (types.includes("vocal")) {
    const v = obj(d.vocal);
    const items: SummaryItem[] = [];
    const mode = str(v.mode);
    push(items, "Pasirinkimas", label(VOCAL_MODES.labels, v.mode), true);
    if (VOCAL_MODES_WITH_STRENGTH.has(mode) && typeof v.strength === "number") {
      push(items, "Pageidaujamas sumažinimas", `${v.strength}% – ${describeVocalStrength(v.strength)}`, true);
    }
    push(items, "Pastabos", str(v.notes));
    sections.push(...section("Vokalas", items));
  }

  if (types.includes("audio")) {
    const a = obj(d.audio);
    const items: SummaryItem[] = [];
    push(items, "Veiksmai", labelList(AUDIO_ACTIONS.labels, a.actions), true);
    push(items, "Pastabos", str(a.notes));
    sections.push(...section("Garso kokybė ir garsumas", items));
  }

  if (types.includes("format")) {
    const f = obj(d.format);
    const items: SummaryItem[] = [];
    push(items, "Keisti į", f.target === "other" ? str(f.other) : label(AUDIO_FORMATS.labels, f.target), true);
    sections.push(...section("Formato keitimas", items));
  }

  if (types.includes("other")) {
    const items: SummaryItem[] = [];
    push(items, "Aprašymas", str(d.other_text));
    sections.push(...section("Kitas garso darbas", items));
  }

  const o = obj(d.output);
  const out: SummaryItem[] = [];
  push(out, "Failo formatas", o.format === "other" ? str(o.format_other) : label(OUTPUT_FORMATS.labels, o.format));
  push(out, "Garso kokybė", label(OUTPUT_QUALITY.labels, o.quality));
  push(out, "Versijos", label(OUTPUT_VERSIONS.labels, o.versions));
  if (typeof o.keep_original === "boolean") push(out, "Palikti originalų failą", o.keep_original ? "Taip" : "Ne");
  push(out, "Kiti reikalavimai", str(o.requirements));
  sections.push(...section("Galutinis rezultatas", out));

  return sections;
}

function describeEvent(d: Obj): SummarySection[] {
  const info: SummaryItem[] = [];
  push(info, "Data", str(d.event_date), true);
  const start = str(d.start_time);
  const end = str(d.end_time);
  push(info, "Laikas", start ? `${start}${end ? ` – ${end}` : ""}` : "", true);
  push(info, "Vieta", str(d.location), true);
  push(info, "Pobūdis", d.event_type === "other" ? str(d.event_type_other) : label(EVENT_TYPES.labels, d.event_type));
  if (typeof d.attendees === "number") push(info, "Dalyvių skaičius", String(d.attendees));

  const help: SummaryItem[] = [];
  push(help, "Reikalingos paslaugos", labelList(EVENT_SERVICES.labels, d.services), true);
  push(help, "Pagalba renginio metu", labelList(EVENT_DURING.labels, d.during));
  push(help, "Kita", str(d.during_other));

  const contact: SummaryItem[] = [];
  push(contact, "Kontaktinis asmuo", str(d.contact_name));
  push(contact, "Telefonas", str(d.contact_phone));

  return [
    ...section("Renginio informacija", info),
    ...section("Reikalinga pagalba", help),
    ...section("Koordinavimas", contact),
  ];
}
