"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, describedBy } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";
import { PasswordInput } from "@/components/auth/password-input";
import { createClient } from "@/lib/supabase/client";
import { changePasswordSchema, fieldErrors } from "@/lib/auth-schemas";
import { authErrorMessage } from "@/lib/auth-messages";

/**
 * Slaptažodžio keitimas: pirmiausia patikrinamas dabartinis slaptažodis
 * (pakartotinis prisijungimas), tik tada nustatomas naujas.
 */
export function PasswordForm({ email }: { email: string }) {
  const form = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setResult(null);
    const parsed = changePasswordSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setLoading(true);
    const supabase = createClient();
    const check = await supabase.auth.signInWithPassword({ email, password: parsed.data.current_password });
    if (check.error) {
      setLoading(false);
      if (check.error.code === "invalid_credentials") setErrors({ current_password: ["Neteisingas dabartinis slaptažodis"] });
      else setResult({ ok: false, text: authErrorMessage(check.error) });
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    setLoading(false);
    if (error) {
      setResult({ ok: false, text: authErrorMessage(error) });
      return;
    }
    form.current?.reset();
    setResult({ ok: true, text: "Slaptažodis pakeistas." });
  }

  return (
    <form ref={form} onSubmit={onSubmit} noValidate className="space-y-4">
      {result ? <Alert tone={result.ok ? "success" : "danger"}>{result.text}</Alert> : null}
      <Field id="current_password" label="Dabartinis slaptažodis" error={errors.current_password?.[0]} required>
        <PasswordInput id="current_password" name="current_password" autoComplete="current-password" {...describedBy("current_password", errors.current_password?.[0])} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="password" label="Naujas slaptažodis" error={errors.password?.[0]} hint="Bent 8 simboliai, raidės ir skaičiai" required>
          <PasswordInput id="password" name="password" autoComplete="new-password" {...describedBy("password", errors.password?.[0])} />
        </Field>
        <Field id="password_confirm" label="Pakartokite naują slaptažodį" error={errors.password_confirm?.[0]} required>
          <PasswordInput id="password_confirm" name="password_confirm" autoComplete="new-password" {...describedBy("password_confirm", errors.password_confirm?.[0])} />
        </Field>
      </div>
      <div className="flex justify-end">
        <Button type="submit" loading={loading}>
          Keisti slaptažodį
        </Button>
      </div>
    </form>
  );
}
