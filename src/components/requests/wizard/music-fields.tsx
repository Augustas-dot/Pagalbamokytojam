"use client";

import { AudioLines, FileAudio, Merge, MicOff, Scissors, SlidersHorizontal, Sparkles, Info } from "lucide-react";
import { ChoiceCard, Segmented } from "@/components/ui/choice-card";
import { Field, Input, Textarea, Select, describedBy } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import {
  AUDIO_ACTIONS,
  AUDIO_FORMATS,
  FADE_OPTIONS,
  MERGE_ACTIONS,
  MUSIC_WORK_TYPES,
  MUSIC_WORK_TYPE_HINTS,
  OUTPUT_FORMATS,
  OUTPUT_QUALITY,
  OUTPUT_VERSIONS,
  PLAY_FULL,
  TRANSITION_EFFECTS,
  TRIM_ACTIONS,
  VOCAL_MODES,
  VOCAL_MODES_WITH_STRENGTH,
  VOCAL_MODE_HINTS,
  VOCAL_STRENGTH_DEFAULTS,
  YES_NO_UNSURE,
  describeVocalStrength,
} from "@/lib/requests/options";
import { DescriptionField, DueDateField, GroupLabel, Section, SubPanel, TitleField, UrgentField } from "./common-fields";
import type { CommonDraft, ErrorMap, MusicDraft } from "./types";
import { firstError, toggle } from "./types";

const WORK_ICONS = {
  trim: Scissors,
  merge: Merge,
  vocal: MicOff,
  audio: SlidersHorizontal,
  format: FileAudio,
  other: Sparkles,
} as const;

type Props = {
  common: CommonDraft;
  setCommon: (p: Partial<CommonDraft>) => void;
  value: MusicDraft;
  onChange: (next: MusicDraft) => void;
  errors: ErrorMap;
};

export function MusicFields({ common, setCommon, value, onChange, errors }: Props) {
  const d = value;
  const set = (patch: Partial<MusicDraft>) => onChange({ ...d, ...patch });
  const trim = d.trim ?? { actions: [] };
  const merge = d.merge ?? { actions: [] };
  const vocal = d.vocal ?? {};
  const audio = d.audio ?? { actions: [] };
  const format = d.format ?? {};
  const output = d.output ?? {};
  const types = d.work_types ?? [];
  const e = (p: string) => firstError(errors, `details.${p}`);

  return (
    <div className="space-y-5">
      <Section title="Pagrindinė informacija" step="1 dalis">
        <TitleField value={common} onChange={setCommon} errors={errors} placeholder="Pvz., Muzika Kalėdų šventei" />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="purpose" label="Kam reikalinga ši muzika?" optional hint="Pvz., šokio pasirodymui, fonui, dainavimui.">
            <Input id="purpose" value={d.purpose ?? ""} maxLength={300} onChange={(ev) => set({ purpose: ev.target.value })} />
          </Field>
          <Field id="event_name" label="Renginio ar veiklos pavadinimas" optional>
            <Input id="event_name" value={d.event_name ?? ""} maxLength={200} onChange={(ev) => set({ event_name: ev.target.value })} />
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 sm:items-start">
          <DueDateField value={common} onChange={setCommon} errors={errors} />
          <div className="sm:pt-7">
            <UrgentField value={common} onChange={setCommon} />
          </div>
        </div>
      </Section>

      <Section title="Kokio darbo reikia?" description="Galite pasirinkti kelis variantus – atsiras papildomi klausimai." step="2 dalis">
        <fieldset>
          <legend className="sr-only">Darbo tipai</legend>
          {e("work_types") ? (
            <p role="alert" className="mb-3 text-[0.8rem] font-medium text-danger">
              {e("work_types")}
            </p>
          ) : null}
          <div className="grid gap-2.5 sm:grid-cols-2">
            {MUSIC_WORK_TYPES.values.map((t) => {
              const Icon = WORK_ICONS[t];
              return (
                <ChoiceCard
                  key={t}
                  name="work_types"
                  value={t}
                  checked={types.includes(t)}
                  onChange={(on) => set({ work_types: toggle(types, t, on) })}
                  title={MUSIC_WORK_TYPES.labels[t]}
                  description={MUSIC_WORK_TYPE_HINTS[t]}
                  icon={<Icon />}
                />
              );
            })}
          </div>
        </fieldset>

        {types.includes("trim") ? (
          <SubPanel title="Muzikos karpymas">
            <fieldset>
              <legend>
                <GroupLabel error={e("trim.actions")}>Ką reikia padaryti?</GroupLabel>
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {TRIM_ACTIONS.values.map((a) => (
                  <ChoiceCard key={a} compact name="trim_actions" value={a} checked={(trim.actions ?? []).includes(a)} onChange={(on) => set({ trim: { ...trim, actions: toggle(trim.actions, a, on) } })} title={TRIM_ACTIONS.labels[a]} />
                ))}
              </div>
            </fieldset>
            <div className="grid grid-cols-2 gap-4">
              <Field id="trim_start" label="Nuo kurios vietos pradėti?" optional hint="Formatu MM:SS, pvz., 00:35" error={e("trim.start")}>
                <Input id="trim_start" inputMode="numeric" placeholder="00:00" maxLength={6} value={trim.start ?? ""} onChange={(ev) => set({ trim: { ...trim, start: formatMmss(ev.target.value) } })} {...describedBy("trim_start", e("trim.start"), true)} />
              </Field>
              <Field id="trim_end" label="Iki kurios vietos palikti?" optional hint="Pvz., 02:10" error={e("trim.end")}>
                <Input id="trim_end" inputMode="numeric" placeholder="00:00" maxLength={6} value={trim.end ?? ""} onChange={(ev) => set({ trim: { ...trim, end: formatMmss(ev.target.value) } })} {...describedBy("trim_end", e("trim.end"), true)} />
              </Field>
            </div>
            <div>
              <GroupLabel>Ar reikia sklandaus pradžios ir pabaigos užbaigimo?</GroupLabel>
              <Segmented name="trim_fade" label="Užbaigimo efektas" value={trim.fade ?? "unsure"} onChange={(v) => set({ trim: { ...trim, fade: v } })} options={FADE_OPTIONS.values.map((v) => ({ value: v, label: FADE_OPTIONS.labels[v] }))} />
            </div>
            <Field id="trim_notes" label="Papildomi paaiškinimai" optional hint="Pvz., „palikti tik antrą priedainį“ arba „sutrumpinti iki 1,5 min.“">
              <Textarea id="trim_notes" rows={3} value={trim.notes ?? ""} onChange={(ev) => set({ trim: { ...trim, notes: ev.target.value } })} />
            </Field>
          </SubPanel>
        ) : null}

        {types.includes("merge") ? (
          <SubPanel title="Muzikos sujungimas">
            <fieldset>
              <legend>
                <GroupLabel error={e("merge.actions")}>Kaip sujungti?</GroupLabel>
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {MERGE_ACTIONS.values.map((a) => (
                  <ChoiceCard key={a} compact name="merge_actions" value={a} checked={(merge.actions ?? []).includes(a)} onChange={(on) => set({ merge: { ...merge, actions: toggle(merge.actions, a, on) } })} title={MERGE_ACTIONS.labels[a]} />
                ))}
              </div>
            </fieldset>
            <div className="flex gap-2 rounded-lg bg-accent-soft px-3 py-2.5 text-[0.82rem] text-[#24479f]">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
              Kitame žingsnyje įkelsite dainas ir galėsite jas sudėlioti reikiama tvarka.
            </div>
            <Field id="merge_order" label="Kokia turi būti dainų tvarka?" optional hint="Jei tvarka nurodyta failų sąraše, šį lauką galite palikti tuščią.">
              <Textarea id="merge_order" rows={2} value={merge.order_notes ?? ""} onChange={(ev) => set({ merge: { ...merge, order_notes: ev.target.value } })} />
            </Field>
            <div>
              <GroupLabel>Ar dainos turi pereiti viena į kitą sklandžiai?</GroupLabel>
              <Segmented name="merge_smooth" label="Sklandus perėjimas" value={merge.smooth ?? "unsure"} onChange={(v) => set({ merge: { ...merge, smooth: v } })} options={YES_NO_UNSURE.values.map((v) => ({ value: v, label: YES_NO_UNSURE.labels[v] }))} />
            </div>
            <div>
              <GroupLabel>Ar reikia perėjimo efekto?</GroupLabel>
              <Segmented name="merge_transition" label="Perėjimo efektas" value={merge.transition ?? "unsure"} onChange={(v) => set({ merge: { ...merge, transition: v } })} options={TRANSITION_EFFECTS.values.map((v) => ({ value: v, label: TRANSITION_EFFECTS.labels[v] }))} />
            </div>
            <div>
              <GroupLabel>Ar kiekviena daina turi groti iki galo?</GroupLabel>
              <Segmented name="merge_full" label="Ar dainos groja iki galo" value={merge.play_full ?? "yes"} onChange={(v) => set({ merge: { ...merge, play_full: v } })} options={PLAY_FULL.values.map((v) => ({ value: v, label: PLAY_FULL.labels[v] }))} />
            </div>
            <Field id="merge_notes" label="Kita informacija" optional>
              <Textarea id="merge_notes" rows={2} value={merge.notes ?? ""} onChange={(ev) => set({ merge: { ...merge, notes: ev.target.value } })} />
            </Field>
          </SubPanel>
        ) : null}

        {types.includes("vocal") ? (
          <SubPanel title="Vokalo pašalinimas arba sumažinimas">
            <fieldset>
              <legend>
                <GroupLabel error={e("vocal.mode")}>Ką daryti su dainininko balsu?</GroupLabel>
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {VOCAL_MODES.values.map((m) => (
                  <ChoiceCard
                    key={m}
                    type="radio"
                    compact
                    name="vocal_mode"
                    value={m}
                    checked={vocal.mode === m}
                    onChange={() => set({ vocal: { ...vocal, mode: m, strength: VOCAL_STRENGTH_DEFAULTS[m] ?? vocal.strength ?? 50 } })}
                    title={VOCAL_MODES.labels[m]}
                    description={VOCAL_MODE_HINTS[m]}
                  />
                ))}
              </div>
            </fieldset>
            {vocal.mode && VOCAL_MODES_WITH_STRENGTH.has(vocal.mode) ? <VocalSlider value={vocal.strength ?? 50} onChange={(v) => set({ vocal: { ...vocal, strength: v } })} /> : null}
            <div className="flex gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 text-[0.82rem] text-muted">
              <AudioLines className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              <span>Kuo labiau sumažinamas vokalas, tuo mažiau turi girdėtis dainininko balsas. Kai kuriuose įrašuose gali likti vokalo artefaktų.</span>
            </div>
            <Field id="vocal_notes" label="Pastabos" optional hint="Pvz., „pritarimo vokalą palikti“.">
              <Textarea id="vocal_notes" rows={2} value={vocal.notes ?? ""} onChange={(ev) => set({ vocal: { ...vocal, notes: ev.target.value } })} />
            </Field>
          </SubPanel>
        ) : null}

        {types.includes("audio") ? (
          <SubPanel title="Garso kokybė ir garsumas">
            <fieldset>
              <legend>
                <GroupLabel error={e("audio.actions")}>Ką reikia sutvarkyti?</GroupLabel>
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {AUDIO_ACTIONS.values.map((a) => (
                  <ChoiceCard key={a} compact name="audio_actions" value={a} checked={(audio.actions ?? []).includes(a)} onChange={(on) => set({ audio: { ...audio, actions: toggle(audio.actions, a, on) } })} title={AUDIO_ACTIONS.labels[a]} />
                ))}
              </div>
            </fieldset>
            <Field id="audio_notes" label="Pastabos" optional>
              <Textarea id="audio_notes" rows={2} value={audio.notes ?? ""} onChange={(ev) => set({ audio: { ...audio, notes: ev.target.value } })} />
            </Field>
          </SubPanel>
        ) : null}

        {types.includes("format") ? (
          <SubPanel title="Muzikos formato keitimas">
            <div>
              <GroupLabel error={e("format.target")}>Į kokį formatą konvertuoti?</GroupLabel>
              <Segmented name="format_target" label="Formatas" value={format.target ?? ("" as never)} onChange={(v) => set({ format: { ...format, target: v } })} options={AUDIO_FORMATS.values.map((v) => ({ value: v, label: AUDIO_FORMATS.labels[v] }))} />
            </div>
            {format.target === "other" ? (
              <Field id="format_other" label="Koks formatas?" required error={e("format.other")}>
                <Input id="format_other" value={format.other ?? ""} maxLength={100} onChange={(ev) => set({ format: { ...format, other: ev.target.value } })} {...describedBy("format_other", e("format.other"))} />
              </Field>
            ) : null}
          </SubPanel>
        ) : null}

        {types.includes("other") ? (
          <SubPanel title="Kitas garso darbas">
            <Field id="other_text" label="Aprašykite, ko reikia" required error={e("other_text")}>
              <Textarea id="other_text" rows={3} value={d.other_text ?? ""} onChange={(ev) => set({ other_text: ev.target.value })} {...describedBy("other_text", e("other_text"))} />
            </Field>
          </SubPanel>
        ) : null}
      </Section>

      <Section title="Galutinio rezultato nustatymai" description="Jei nežinote – palikite numatytuosius." step="3 dalis">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="output_format" label="Pageidaujamas failo formatas">
            <Select id="output_format" value={output.format ?? "mp3"} onChange={(ev) => set({ output: { ...output, format: ev.target.value as (typeof OUTPUT_FORMATS.values)[number] } })}>
              {OUTPUT_FORMATS.values.map((v) => (
                <option key={v} value={v}>
                  {OUTPUT_FORMATS.labels[v]}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="output_quality" label="Garso kokybė">
            <Select id="output_quality" value={output.quality ?? "high"} onChange={(ev) => set({ output: { ...output, quality: ev.target.value as (typeof OUTPUT_QUALITY.values)[number] } })}>
              {OUTPUT_QUALITY.values.map((v) => (
                <option key={v} value={v}>
                  {OUTPUT_QUALITY.labels[v]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        {output.format === "other" ? (
          <Field id="output_format_other" label="Koks formatas?" required error={e("output.format_other")}>
            <Input id="output_format_other" value={output.format_other ?? ""} onChange={(ev) => set({ output: { ...output, format_other: ev.target.value } })} {...describedBy("output_format_other", e("output.format_other"))} />
          </Field>
        ) : null}
        <div>
          <GroupLabel>Kiek versijų reikia?</GroupLabel>
          <Segmented name="output_versions" label="Versijos" value={output.versions ?? "single"} onChange={(v) => set({ output: { ...output, versions: v } })} options={OUTPUT_VERSIONS.values.map((v) => ({ value: v, label: OUTPUT_VERSIONS.labels[v] }))} />
        </div>
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" className="mt-0.5 size-[18px] accent-[var(--accent)]" checked={output.keep_original ?? false} onChange={(ev) => set({ output: { ...output, keep_original: ev.target.checked } })} />
          <span className="text-sm text-ink">Kartu grąžinti ir originalų (neapdorotą) failą</span>
        </label>
        <Field id="output_requirements" label="Kiti reikalavimai" optional>
          <Textarea id="output_requirements" rows={2} value={output.requirements ?? ""} onChange={(ev) => set({ output: { ...output, requirements: ev.target.value } })} />
        </Field>
      </Section>

      <Section title="Papildoma informacija">
        <DescriptionField value={common} onChange={setCommon} errors={errors} label="Ką dar svarbu žinoti?" placeholder="Pvz., „Muzika skirta 3 klasės šokiui, trukmė turi būti apie 2 minutes.“" rows={4} />
      </Section>
    </div>
  );
}

/** Automatiškai įterpia dvitaškį: „135“ -> „1:35“. */
function formatMmss(raw: string) {
  const digits = raw.replace(/[^\d:]/g, "");
  if (digits.includes(":")) return digits.slice(0, 6);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, -2)}:${digits.slice(-2)}`.slice(0, 6);
}

function VocalSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor="vocal_strength" className="text-sm font-medium text-ink">
          Pageidaujamas vokalo sumažinimas
        </label>
        <span className="font-display text-lg font-bold text-accent tabular-nums">{value}%</span>
      </div>
      <input
        id="vocal_strength"
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="range mt-3"
        style={{ ["--range-pct" as string]: `${value}%` }}
        aria-valuetext={`${value}% – ${describeVocalStrength(value)}`}
      />
      <div className="mt-1 flex justify-between text-[0.72rem] text-subtle" aria-hidden>
        <span>Vos tyliau</span>
        <span>Vidutiniškai</span>
        <span>Beveik be balso</span>
      </div>
      <p className={cn("mt-3 rounded-lg bg-accent-soft px-3 py-2 text-sm font-medium text-[#24479f]")}>{describeVocalStrength(value)}</p>
      <p className="mt-2 text-xs text-muted">Tai jūsų pageidaujamas rezultatas – tikslus sumažinimas priklauso nuo įrašo kokybės.</p>
    </div>
  );
}
