"use client";

import { Field, Input, Textarea, describedBy } from "@/components/ui/field";
import { todayInVilnius } from "@/lib/format";
import type { CommonDraft, ErrorMap } from "./types";
import { firstError } from "./types";

type Props = { value: CommonDraft; onChange: (patch: Partial<CommonDraft>) => void; errors: ErrorMap };

export function TitleField({ value, onChange, errors, label = "Užklausos pavadinimas", placeholder, hint }: Props & { label?: string; placeholder?: string; hint?: string }) {
  const e = firstError(errors, "title");
  return (
    <Field id="title" label={label} required error={e} hint={hint ?? "Trumpai – kad vėliau lengvai rastumėte užklausą sąraše."}>
      <Input id="title" value={value.title} maxLength={150} placeholder={placeholder} onChange={(ev) => onChange({ title: ev.target.value })} {...describedBy("title", e, true)} />
    </Field>
  );
}

export function DueDateField({ value, onChange, errors, label = "Pageidaujamas atlikimo terminas" }: Props & { label?: string }) {
  const e = firstError(errors, "due_date");
  return (
    <Field id="due_date" label={label} optional error={e} hint="Iki kada reikalingas rezultatas.">
      <Input id="due_date" type="date" min={todayInVilnius()} value={value.due_date} onChange={(ev) => onChange({ due_date: ev.target.value })} {...describedBy("due_date", e, true)} />
    </Field>
  );
}

export function DescriptionField({
  value,
  onChange,
  errors,
  label,
  placeholder,
  hint,
  required,
  rows = 5,
}: Props & { label: string; placeholder?: string; hint?: string; required?: boolean; rows?: number }) {
  const e = firstError(errors, "description");
  return (
    <Field id="description" label={label} required={required} optional={!required} error={e} hint={hint}>
      <Textarea id="description" rows={rows} value={value.description} maxLength={10000} placeholder={placeholder} onChange={(ev) => onChange({ description: ev.target.value })} {...describedBy("description", e, Boolean(hint))} />
    </Field>
  );
}

export function UrgentField({ value, onChange }: Omit<Props, "errors">) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface-2 px-4 py-3">
      <input type="checkbox" checked={value.urgent} onChange={(e) => onChange({ urgent: e.target.checked })} className="mt-0.5 size-[18px] shrink-0 accent-[var(--accent)]" />
      <span>
        <span className="block text-sm font-medium text-ink">Tai skubu</span>
        <span className="mt-0.5 block text-[0.8rem] text-muted">Pažymėkite tik tada, kai rezultato tikrai reikia labai greitai.</span>
      </span>
    </label>
  );
}

export function Section({ title, description, children, step }: { title: string; description?: string; children: React.ReactNode; step?: string }) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-xs sm:p-6">
      <div className="mb-5">
        {step ? <p className="mb-1 text-xs font-semibold tracking-wide text-accent uppercase">{step}</p> : null}
        <h3 className="font-display text-[1.05rem] font-semibold tracking-[-0.01em] text-ink">{title}</h3>
        {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

export function SubPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="animate-fade-in-up rounded-xl border border-border bg-surface-2 p-4 sm:p-5">
      <p className="mb-4 text-sm font-semibold text-ink">{title}</p>
      <div className="space-y-5">{children}</div>
    </div>
  );
}

export function GroupLabel({ children, error, id }: { children: React.ReactNode; error?: string; id?: string }) {
  return (
    <div className="mb-2.5">
      <p id={id} className="text-sm font-medium text-ink">
        {children}
      </p>
      {error ? (
        <p role="alert" className="mt-1 text-[0.8rem] font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
