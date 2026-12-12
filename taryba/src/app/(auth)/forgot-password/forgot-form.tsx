"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, describedBy } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";
import { createClient } from "@/lib/supabase/client";
import { emailSchema } from "@/lib/auth-schemas";
import { authErrorMessage } from "@/lib/auth-messages";

export function ForgotForm() {
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const parsed = emailSchema.safeParse(new FormData(e.currentTarget).get("email"));
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message);
      return;
    }
    setFieldError(undefined);
    setLoading(true);
    const { error } = await createClient().auth.resetPasswordForEmail(parsed.data, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setLoading(false);
    // Neatskleidžiame, ar paskyra egzistuoja – rodome klaidą tik dėl limitų.
    if (error && (error.status === 429 || error.code?.startsWith("over_"))) {
      setError(authErrorMessage(error));
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <Alert tone="success" title="Patikrinkite el. paštą">
        Jei šiuo adresu yra paskyra, išsiuntėme slaptažodžio atkūrimo nuorodą. Ji galioja ribotą laiką.
      </Alert>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <Field id="email" label="El. pašto adresas" error={fieldError}>
        <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" autoFocus {...describedBy("email", fieldError)} />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        Siųsti nuorodą
      </Button>
    </form>
  );
}
