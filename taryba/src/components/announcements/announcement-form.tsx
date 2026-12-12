"use client";

import { useActionState } from "react";
import { Field, Input, Select, Textarea, describedBy } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { ButtonLink } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import type { FormState } from "@/lib/types";

export function AnnouncementForm({
  action,
  defaults,
  audiences,
  priorities,
  submitLabel,
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  defaults: { id?: string; title?: string; body?: string; priority?: string; committee?: string };
  audiences: { value: string; label: string }[];
  priorities: { value: string; label: string; hint: string }[];
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, null);
  const err = (k: string) => state?.fieldErrors?.[k]?.[0];
  return (
    <form action={formAction} className="space-y-5" noValidate>
      {defaults.id ? <input type="hidden" name="id" value={defaults.id} /> : null}
      <FormMessage state={state} />
      <Field id="title" label="Pavadinimas" error={err("title")} required>
        <Input id="title" name="title" defaultValue={defaults.title} maxLength={160} {...describedBy("title", err("title"))} />
      </Field>
      <Field id="body" label="Turinys" error={err("body")} required>
        <Textarea id="body" name="body" defaultValue={defaults.body} maxLength={10000} rows={8} {...describedBy("body", err("body"))} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="committee" label="Auditorija" error={err("committee")} required>
          <Select id="committee" name="committee" defaultValue={defaults.committee ?? audiences[0]?.value}>
            {audiences.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </Select>
        </Field>
        <fieldset className="space-y-1.5">
          <legend className="mb-1.5 text-sm font-medium text-ink-2">Prioritetas</legend>
          <div className="space-y-1.5">
            {priorities.map((p) => (
              <label key={p.value} className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border px-3 py-2 text-sm has-checked:border-accent has-checked:bg-accent-soft/50">
                <input type="radio" name="priority" value={p.value} defaultChecked={(defaults.priority ?? "normal") === p.value} className="mt-0.5 accent-[var(--accent)]" />
                <span>
                  <span className="font-medium text-ink">{p.label}</span>
                  <span className="block text-xs text-muted">{p.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-5">
        <ButtonLink href="/announcements" variant="secondary">
          Atšaukti
        </ButtonLink>
        <SubmitButton pendingText="Saugoma…">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
