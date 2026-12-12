"use client";

import { ChoiceCard, Segmented } from "@/components/ui/choice-card";
import { Field, Input, Select, Textarea, describedBy } from "@/components/ui/field";
import {
  DEVICE_TYPES,
  DOCUMENT_OUTPUT_FORMATS,
  DOCUMENT_TASKS,
  OPERATING_SYSTEMS,
  PROBLEM_TYPES,
  SOFTWARE_APPS,
  SOFTWARE_HELP_TYPES,
  SUPPORT_MODES,
  URGENCY,
} from "@/lib/requests/options";
import { DescriptionField, DueDateField, GroupLabel, Section, TitleField, UrgentField } from "./common-fields";
import type { CommonDraft, ComputerDraft, DocumentsDraft, ErrorMap, OtherDraft, SoftwareDraft } from "./types";
import { firstError, toggle } from "./types";

type Base<T> = {
  common: CommonDraft;
  setCommon: (p: Partial<CommonDraft>) => void;
  value: T;
  onChange: (next: T) => void;
  errors: ErrorMap;
};

function SupportMode({ value, onChange }: { value: (typeof SUPPORT_MODES.values)[number] | undefined; onChange: (v: (typeof SUPPORT_MODES.values)[number]) => void }) {
  return (
    <div>
      <GroupLabel>Kokios pagalbos pageidaujate?</GroupLabel>
      <Segmented name="support_mode" label="Pagalbos būdas" value={value ?? "either"} onChange={onChange} options={SUPPORT_MODES.values.map((v) => ({ value: v, label: SUPPORT_MODES.labels[v] }))} />
    </div>
  );
}

// ---------------------------------------------------------------------------
export function ComputerFields({ common, setCommon, value: d, onChange, errors }: Base<ComputerDraft>) {
  const set = (p: Partial<ComputerDraft>) => onChange({ ...d, ...p });
  const e = (p: string) => firstError(errors, `details.${p}`);
  return (
    <div className="space-y-5">
      <Section title="Kokia problema?" step="1 dalis">
        <fieldset>
          <legend className="sr-only">Problemos tipas</legend>
          {e("problem_type") ? (
            <p role="alert" className="mb-3 text-[0.8rem] font-medium text-danger">
              {e("problem_type")}
            </p>
          ) : null}
          <div className="grid gap-2 sm:grid-cols-2">
            {PROBLEM_TYPES.values.map((p) => (
              <ChoiceCard key={p} type="radio" compact name="problem_type" value={p} checked={d.problem_type === p} onChange={() => set({ problem_type: p })} title={PROBLEM_TYPES.labels[p]} />
            ))}
          </div>
        </fieldset>
      </Section>

      <Section title="Problemos detalės" step="2 dalis">
        <TitleField value={common} onChange={setCommon} errors={errors} label="Trumpas pavadinimas" placeholder="Pvz., Neveikia projektorius 204 kab." />
        <DescriptionField value={common} onChange={setCommon} errors={errors} required label="Problemos aprašymas" placeholder="Kas vyksta? Kokį pranešimą matote ekrane?" hint="Kuo tiksliau aprašysite, tuo greičiau padėsime." />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="device_type" label="Įrenginio tipas">
            <Select id="device_type" value={d.device_type ?? "other"} onChange={(ev) => set({ device_type: ev.target.value as (typeof DEVICE_TYPES.values)[number] })}>
              {DEVICE_TYPES.values.map((v) => (
                <option key={v} value={v}>
                  {DEVICE_TYPES.labels[v]}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="os" label="Operacinė sistema">
            <Select id="os" value={d.os ?? "unknown"} onChange={(ev) => set({ os: ev.target.value as (typeof OPERATING_SYSTEMS.values)[number] })}>
              {OPERATING_SYSTEMS.values.map((v) => (
                <option key={v} value={v}>
                  {OPERATING_SYSTEMS.labels[v]}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="app_name" label="Programos pavadinimas" optional hint="Jei problema susijusi su programa.">
            <Input id="app_name" value={d.app_name ?? ""} maxLength={200} onChange={(ev) => set({ app_name: ev.target.value })} />
          </Field>
          <Field id="location" label="Kur yra įrenginys?" optional hint="Pvz., 204 kabinetas.">
            <Input id="location" value={d.location ?? ""} maxLength={200} onChange={(ev) => set({ location: ev.target.value })} />
          </Field>
        </div>
        <Field id="started_when" label="Kada problema prasidėjo?" optional hint="Pvz., „vakar po atnaujinimo“.">
          <Input id="started_when" value={d.started_when ?? ""} maxLength={300} onChange={(ev) => set({ started_when: ev.target.value })} />
        </Field>
        <Field id="tried" label="Ką jau bandėte padaryti?" optional>
          <Textarea id="tried" rows={3} value={d.tried ?? ""} onChange={(ev) => set({ tried: ev.target.value })} />
        </Field>
        <div>
          <GroupLabel>Ar problema skubi?</GroupLabel>
          <Segmented name="urgency" label="Skubumas" value={d.urgency ?? "not_urgent"} onChange={(v) => set({ urgency: v })} options={URGENCY.values.map((v) => ({ value: v, label: URGENCY.labels[v] }))} />
        </div>
        <SupportMode value={d.support_mode} onChange={(v) => set({ support_mode: v })} />
        <p className="rounded-lg bg-surface-2 px-3 py-2.5 text-[0.82rem] text-muted">Ekrano nuotraukas ar įrenginio nuotraukas galėsite pridėti kitame žingsnyje.</p>
      </Section>
    </div>
  );
}

// ---------------------------------------------------------------------------
export function SoftwareFields({ common, setCommon, value: d, onChange, errors }: Base<SoftwareDraft>) {
  const set = (p: Partial<SoftwareDraft>) => onChange({ ...d, ...p });
  const e = (p: string) => firstError(errors, `details.${p}`);
  return (
    <div className="space-y-5">
      <Section title="Su kuria programa reikia pagalbos?" step="1 dalis">
        <fieldset>
          <legend className="sr-only">Programos</legend>
          {e("apps") ? (
            <p role="alert" className="mb-3 text-[0.8rem] font-medium text-danger">
              {e("apps")}
            </p>
          ) : null}
          <div className="grid gap-2 sm:grid-cols-2">
            {SOFTWARE_APPS.values.map((a) => (
              <ChoiceCard key={a} compact name="apps" value={a} checked={(d.apps ?? []).includes(a)} onChange={(on) => set({ apps: toggle(d.apps, a, on) })} title={SOFTWARE_APPS.labels[a]} />
            ))}
          </div>
        </fieldset>
        {(d.apps ?? []).includes("other") ? (
          <Field id="app_other" label="Kokia programa?" required error={e("app_other")}>
            <Input id="app_other" value={d.app_other ?? ""} maxLength={200} onChange={(ev) => set({ app_other: ev.target.value })} {...describedBy("app_other", e("app_other"))} />
          </Field>
        ) : null}
        <div>
          <GroupLabel error={e("help_type")}>Kokios pagalbos reikia?</GroupLabel>
          <div className="grid gap-2 sm:grid-cols-2">
            {SOFTWARE_HELP_TYPES.values.map((h) => (
              <ChoiceCard key={h} type="radio" compact name="help_type" value={h} checked={d.help_type === h} onChange={() => set({ help_type: h })} title={SOFTWARE_HELP_TYPES.labels[h]} />
            ))}
          </div>
        </div>
      </Section>
      <Section title="Detalės" step="2 dalis">
        <TitleField value={common} onChange={setCommon} errors={errors} placeholder="Pvz., Kaip įterpti vaizdo įrašą į PowerPoint" />
        <DescriptionField value={common} onChange={setCommon} errors={errors} required label="Ko jums reikia?" placeholder="Aprašykite, ką norite padaryti ir kas nepavyksta." />
        <div className="grid gap-5 sm:grid-cols-2 sm:items-start">
          <DueDateField value={common} onChange={setCommon} errors={errors} />
          <div className="sm:pt-7">
            <UrgentField value={common} onChange={setCommon} />
          </div>
        </div>
        <SupportMode value={d.support_mode} onChange={(v) => set({ support_mode: v })} />
      </Section>
    </div>
  );
}

// ---------------------------------------------------------------------------
export function DocumentsFields({ common, setCommon, value: d, onChange, errors }: Base<DocumentsDraft>) {
  const set = (p: Partial<DocumentsDraft>) => onChange({ ...d, ...p });
  const e = (p: string) => firstError(errors, `details.${p}`);
  return (
    <div className="space-y-5">
      <Section title="Koks darbas?" description="Galite pasirinkti kelis." step="1 dalis">
        <fieldset>
          <legend className="sr-only">Darbo tipai</legend>
          {e("task_types") ? (
            <p role="alert" className="mb-3 text-[0.8rem] font-medium text-danger">
              {e("task_types")}
            </p>
          ) : null}
          <div className="grid gap-2 sm:grid-cols-2">
            {DOCUMENT_TASKS.values.map((t) => (
              <ChoiceCard key={t} compact name="task_types" value={t} checked={(d.task_types ?? []).includes(t)} onChange={(on) => set({ task_types: toggle(d.task_types, t, on) })} title={DOCUMENT_TASKS.labels[t]} />
            ))}
          </div>
        </fieldset>
      </Section>
      <Section title="Detalės" step="2 dalis">
        <TitleField value={common} onChange={setCommon} errors={errors} placeholder="Pvz., Prezentacija tėvų susirinkimui" />
        <Field id="desired_result" label="Koks turi būti rezultatas?" required error={e("desired_result")} hint="Pvz., „10 skaidrių, mokyklos spalvos, didesnis šriftas“.">
          <Textarea id="desired_result" rows={4} value={d.desired_result ?? ""} onChange={(ev) => set({ desired_result: ev.target.value })} {...describedBy("desired_result", e("desired_result"), true)} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="output_format" label="Galutinis formatas">
            <Select id="output_format" value={d.output_format ?? "any"} onChange={(ev) => set({ output_format: ev.target.value as (typeof DOCUMENT_OUTPUT_FORMATS.values)[number] })}>
              {DOCUMENT_OUTPUT_FORMATS.values.map((v) => (
                <option key={v} value={v}>
                  {DOCUMENT_OUTPUT_FORMATS.labels[v]}
                </option>
              ))}
            </Select>
          </Field>
          {d.output_format === "other" ? (
            <Field id="format_other" label="Koks formatas?" required error={e("format_other")}>
              <Input id="format_other" value={d.format_other ?? ""} maxLength={100} onChange={(ev) => set({ format_other: ev.target.value })} {...describedBy("format_other", e("format_other"))} />
            </Field>
          ) : null}
        </div>
        <DescriptionField value={common} onChange={setCommon} errors={errors} label="Papildomi paaiškinimai" rows={3} />
        <div className="grid gap-5 sm:grid-cols-2 sm:items-start">
          <DueDateField value={common} onChange={setCommon} errors={errors} />
          <div className="sm:pt-7">
            <UrgentField value={common} onChange={setCommon} />
          </div>
        </div>
        <p className="rounded-lg bg-surface-2 px-3 py-2.5 text-[0.82rem] text-muted">Pradinį dokumentą, pavyzdžius ir nuorodas pridėsite kitame žingsnyje.</p>
      </Section>
    </div>
  );
}

// ---------------------------------------------------------------------------
export function OtherFields({ common, setCommon, value: d, onChange, errors }: Base<OtherDraft>) {
  return (
    <div className="space-y-5">
      <Section title="Aprašykite savo poreikį" description="Kartu rasime sprendimą.">
        <TitleField value={common} onChange={setCommon} errors={errors} placeholder="Trumpai: ko reikia?" />
        <DescriptionField value={common} onChange={setCommon} errors={errors} required label="Aprašymas" placeholder="Kas reikalinga, kokio rezultato tikitės, ar yra kokių apribojimų." rows={6} />
        <div className="grid gap-5 sm:grid-cols-2 sm:items-start">
          <DueDateField value={common} onChange={setCommon} errors={errors} />
          <div className="sm:pt-7">
            <UrgentField value={common} onChange={setCommon} />
          </div>
        </div>
        <SupportMode value={d.support_mode} onChange={(v) => onChange({ ...d, support_mode: v })} />
      </Section>
    </div>
  );
}
