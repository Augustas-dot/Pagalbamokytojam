"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, describedBy } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";
import { PasswordInput } from "@/components/auth/password-input";
import { createClient } from "@/lib/supabase/client";
import { fieldErrors, resetSchema } from "@/lib/auth-schemas";
import { authErrorMessage } from "@/lib/auth-messages";

export function ResetForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const parsed = resetSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setLoading(true);
    const { error } = await createClient().auth.updateUser({ password: parsed.data.password });
    if (error) {
      setLoading(false);
      setError(authErrorMessage(error));
      return;
    }
    router.replace("/dashboard?password=changed");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <Field id="password" label="Naujas slaptažodis" error={errors.password?.[0]} hint="Bent 8 simboliai, raidės ir skaičiai">
        <PasswordInput id="password" name="password" autoComplete="new-password" autoFocus {...describedBy("password", errors.password?.[0])} />
      </Field>
      <Field id="password_confirm" label="Pakartokite slaptažodį" error={errors.password_confirm?.[0]}>
        <PasswordInput id="password_confirm" name="password_confirm" autoComplete="new-password" {...describedBy("password_confirm", errors.password_confirm?.[0])} />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        Išsaugoti slaptažodį
      </Button>
    </form>
  );
}
