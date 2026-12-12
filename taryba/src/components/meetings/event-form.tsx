"use client";

import { useActionState } from "react";
import { Field, Input, Select, Textarea, Checkbox, describedBy } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { ButtonLink } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { EVENT_TYPE_LABEL } from "@/lib/roles";
import type { FormState } from "@/lib/types";

type Defaults = {
  id?: string;
  title?: string;
  description?: string;
  location?: string;
  event_type?: string;
  date?: string;
  start_time?: string;
  end_time?: string;
  committee?: string;
  track_attendance?: boolean;
};

export function EventForm({
  action,
  defaults,
  audiences,
  submitLabel,
  cancelHref,
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  defaults: Defaults;
  audiences: { value: string; label: string }[];
  submitLabel: string;
  cancelHref: string;
}) {
  const [state, formAction] = useActionState(action, null);
  const err = (k: string) => state?.fieldErrors?.[k]?.[0];

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {defaults.id ? <input type="hidden" name="id" value={defaults.id} /> : null}
      <FormMessage state={state} />
      <Field id="title" label="Pavadinimas" error={err("title")} required>
        <Input id="title" name="title" defaultValue={defaults.title} maxLength={140} placeholder="Pvz. Visuotinis tarybos susirinkimas" {...describedBy("title", err("title"))} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="date" label="Data" error={err("date")} required>
          <Input id="date" name="date" type="date" defaultValue={defaults.date} {...describedBy("date", err("date"))} />
        </Field>
        <Field id="start_time" label="Pradžia" error={err("start_time")} required>
          <Input id="start_time" name="start_time" type="time" defaultValue={defaults.start_time ?? "15:00"} {...describedBy("start_time", err("start_time"))} />
        </Field>
        <Field id="end_time" label="Pabaiga" error={err("end_time")} required>
          <Input id="end_time" name="end_time" type="time" defaultValue={defaults.end_time ?? "16:00"} {...describedBy("end_time", err("end_time"))} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="event_type" label="Susirinkimo tipas" error={err("event_type")} required>
          <Select id="event_type" name="event_type" defaultValue={defaults.event_type ?? "general_meeting"}>
            {Object.entries(EVENT_TYPE_LABEL).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="committee" label="Auditorija" error={err("committee")} hint={audiences.length === 1 ? "Galite kurti tik savo komiteto susirinkimus" : undefined} required>
          <Select id="committee" name="committee" defaultValue={defaults.committee ?? audiences[0]?.value}>
            {audiences.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field id="location" label="Vieta" error={err("location")}>
        <Input id="location" name="location" defaultValue={defaults.location} maxLength={140} placeholder="Pvz. 204 kab. arba aktų salė" />
      </Field>
      <Field id="description" label="Aprašymas" error={err("description")} hint="Darbotvarkė, ką pasiruošti ir pan.">
        <Textarea id="description" name="description" defaultValue={defaults.description} maxLength={5000} rows={5} />
      </Field>
      <Checkbox
        name="track_attendance"
        defaultChecked={defaults.track_attendance ?? true}
        label={
          <>
            <span className="font-medium text-ink">Žymėti lankomumą</span>
            <span className="block text-[13px] text-muted">Susirinkimas bus įtrauktas į lankomumo statistiką.</span>
          </>
        }
      />
      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-5">
        <ButtonLink href={cancelHref} variant="secondary">
          Atšaukti
        </ButtonLink>
        <SubmitButton pendingText="Saugoma…">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
