"use client";

import { AlertTriangle } from "lucide-react";
import { ChoiceCard } from "@/components/ui/choice-card";
import { Field, Input, Select, Textarea, describedBy } from "@/components/ui/field";
import { todayInVilnius } from "@/lib/format";
import { EVENT_DURING, EVENT_SERVICES, EVENT_TYPES } from "@/lib/requests/options";
import { DescriptionField, GroupLabel, Section, TitleField } from "./common-fields";
import type { CommonDraft, ErrorMap, EventDraft } from "./types";
import { firstError, toggle } from "./types";

type Props = {
  common: CommonDraft;
  setCommon: (p: Partial<CommonDraft>) => void;
  value: EventDraft;
  onChange: (next: EventDraft) => void;
  errors: ErrorMap;
};

export function EventFields({ common, setCommon, value: d, onChange, errors }: Props) {
  const set = (patch: Partial<EventDraft>) => onChange({ ...d, ...patch });
  const e = (p: string) => firstError(errors, `details.${p}`);

  return (
    <div className="space-y-5">
      <Section title="Renginio informacija" step="1 dalis">
        <TitleField value={common} onChange={setCommon} errors={errors} label="Renginio pavadinimas" placeholder="Pvz., Kalėdinis koncertas" hint="Kaip vadinamas renginys." />
        <div className="grid gap-5 sm:grid-cols-3">
          <Field id="event_date" label="Renginio data" required error={e("event_date")}>
            <Input id="event_date" type="date" min={todayInVilnius()} value={d.event_date ?? ""} onChange={(ev) => set({ event_date: ev.target.value })} {...describedBy("event_date", e("event_date"))} />
          </Field>
          <Field id="start_time" label="Pradžios laikas" required error={e("start_time")}>
            <Input id="start_time" type="time" value={d.start_time ?? ""} onChange={(ev) => set({ start_time: ev.target.value })} {...describedBy("start_time", e("start_time"))} />
          </Field>
          <Field id="end_time" label="Numatoma pabaiga" optional error={e("end_time")}>
            <Input id="end_time" type="time" value={d.end_time ?? ""} onChange={(ev) => set({ end_time: ev.target.value })} {...describedBy("end_time", e("end_time"))} />
          </Field>
        </div>
        <div className="flex gap-2.5 rounded-xl border border-[#f4dfb8] bg-warning-soft px-4 py-3 text-sm text-[#7a4805]">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>Renginio paslaugos priklauso nuo galimybių ir turi būti patvirtintos administratoriaus. Apie patvirtinimą gausite pranešimą.</span>
        </div>
        <Field id="location" label="Renginio vieta" required hint="Pvz., aktų salė, sporto salė, mokyklos kiemas." error={e("location")}>
          <Input id="location" value={d.location ?? ""} maxLength={300} onChange={(ev) => set({ location: ev.target.value })} {...describedBy("location", e("location"), true)} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="event_type" label="Renginio pobūdis" required error={e("event_type")}>
            <Select id="event_type" value={d.event_type ?? ""} onChange={(ev) => set({ event_type: ev.target.value as (typeof EVENT_TYPES.values)[number] })} {...describedBy("event_type", e("event_type"))}>
              <option value="" disabled>
                Pasirinkite…
              </option>
              {EVENT_TYPES.values.map((v) => (
                <option key={v} value={v}>
                  {EVENT_TYPES.labels[v]}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="attendees" label="Numatomas dalyvių skaičius" optional>
            <Input
              id="attendees"
              type="number"
              inputMode="numeric"
              min={1}
              max={100000}
              value={d.attendees ?? ""}
              onChange={(ev) => set({ attendees: ev.target.value ? Math.max(1, Math.min(100000, Math.round(Number(ev.target.value)))) : null })}
            />
          </Field>
        </div>
        {d.event_type === "other" ? (
          <Field id="event_type_other" label="Koks tai renginys?" required error={e("event_type_other")}>
            <Input id="event_type_other" value={d.event_type_other ?? ""} maxLength={200} onChange={(ev) => set({ event_type_other: ev.target.value })} {...describedBy("event_type_other", e("event_type_other"))} />
          </Field>
        ) : null}
      </Section>

      <Section title="Kokios pagalbos reikės?" description="Pažymėkite viską, kas tinka." step="2 dalis">
        <fieldset>
          <legend className="sr-only">Reikalingos paslaugos</legend>
          {e("services") ? (
            <p role="alert" className="mb-3 text-[0.8rem] font-medium text-danger">
              {e("services")}
            </p>
          ) : null}
          <div className="grid gap-2 sm:grid-cols-2">
            {EVENT_SERVICES.values.map((s) => (
              <ChoiceCard key={s} compact name="services" value={s} checked={(d.services ?? []).includes(s)} onChange={(on) => set({ services: toggle(d.services, s, on) })} title={EVENT_SERVICES.labels[s]} />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>
            <GroupLabel>Renginio metu reikalinga pagalba</GroupLabel>
          </legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {EVENT_DURING.values.map((s) => (
              <ChoiceCard key={s} compact name="during" value={s} checked={(d.during ?? []).includes(s)} onChange={(on) => set({ during: toggle(d.during, s, on) })} title={EVENT_DURING.labels[s]} />
            ))}
          </div>
        </fieldset>
        {(d.during ?? []).includes("other") ? (
          <Field id="during_other" label="Kokia kita pagalba?" optional>
            <Textarea id="during_other" rows={2} value={d.during_other ?? ""} onChange={(ev) => set({ during_other: ev.target.value })} />
          </Field>
        ) : null}
      </Section>

      <Section title="Koordinavimas ir pastabos" description="Scenarijų, muzikos sąrašą ir dainų nuorodas pridėsite kitame žingsnyje." step="3 dalis">
        <DescriptionField value={common} onChange={setCommon} errors={errors} label="Pastabos dėl renginio" placeholder="Pvz., programos eiga, kada reikia paleisti muziką, kiek bus mikrofonų." rows={4} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="contact_name" label="Kontaktinis asmuo renginio metu" optional hint="Jei tai ne jūs.">
            <Input id="contact_name" autoComplete="name" value={d.contact_name ?? ""} maxLength={120} onChange={(ev) => set({ contact_name: ev.target.value })} />
          </Field>
          <Field id="contact_phone" label="Telefono numeris" optional error={e("contact_phone")} hint="Tik jei reikia koordinuoti renginio dieną.">
            <Input id="contact_phone" type="tel" autoComplete="tel" inputMode="tel" value={d.contact_phone ?? ""} maxLength={24} onChange={(ev) => set({ contact_phone: ev.target.value })} {...describedBy("contact_phone", e("contact_phone"), true)} />
          </Field>
        </div>
      </Section>
    </div>
  );
}
