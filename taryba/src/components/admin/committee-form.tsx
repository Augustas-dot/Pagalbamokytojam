"use client";

import { useActionState } from "react";
import { updateCommittee } from "@/server/admin";
import { Field, Input, Textarea, describedBy } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

export function CommitteeForm({ id, name, description }: { id: number; name: string; description: string }) {
  const [state, action] = useActionState(updateCommittee, null);
  const err = (k: string) => state?.fieldErrors?.[k]?.[0];
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <FormMessage state={state} />
      <Field id={`c${id}-name`} label="Pavadinimas" error={err("name")} required>
        <Input id={`c${id}-name`} name="name" defaultValue={name} maxLength={80} {...describedBy(`c${id}-name`, err("name"))} />
      </Field>
      <Field id={`c${id}-description`} label="Aprašymas" error={err("description")} hint="Rodomas komiteto puslapyje">
        <Textarea id={`c${id}-description`} name="description" defaultValue={description} maxLength={2000} rows={4} />
      </Field>
      <div className="flex justify-end">
        <SubmitButton size="sm" pendingText="Saugoma…">Išsaugoti</SubmitButton>
      </div>
    </form>
  );
}
