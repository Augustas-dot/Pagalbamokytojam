"use client";

import { useActionState } from "react";
import { Field, Input, describedBy } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";
import { updateProfile } from "@/server/profile";

export function ProfileForm({ defaults }: { defaults: { first_name: string; last_name: string; class_name: string; email: string } }) {
  const [state, action] = useActionState(updateProfile, null);
  const err = (k: string) => state?.fieldErrors?.[k]?.[0];
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="first_name" label="Vardas" error={err("first_name")} required>
          <Input id="first_name" name="first_name" defaultValue={defaults.first_name} autoComplete="given-name" maxLength={60} {...describedBy("first_name", err("first_name"))} />
        </Field>
        <Field id="last_name" label="Pavardė" error={err("last_name")} required>
          <Input id="last_name" name="last_name" defaultValue={defaults.last_name} autoComplete="family-name" maxLength={60} {...describedBy("last_name", err("last_name"))} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="class_name" label="Klasė" error={err("class_name")} required>
          <Input id="class_name" name="class_name" defaultValue={defaults.class_name} maxLength={12} {...describedBy("class_name", err("class_name"))} />
        </Field>
        <Field id="email" label="El. paštas" hint="El. pašto keisti negalima – kreipkitės į administratorių.">
          <Input id="email" value={defaults.email} disabled readOnly />
        </Field>
      </div>
      <div className="flex justify-end">
        <SubmitButton pendingText="Saugoma…">Išsaugoti</SubmitButton>
      </div>
    </form>
  );
}
