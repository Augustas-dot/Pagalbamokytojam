"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input, describedBy } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";
import { PasswordInput } from "@/components/auth/password-input";
import { createClient } from "@/lib/supabase/client";
import { fieldErrors, loginSchema } from "@/lib/auth-schemas";
import { authErrorMessage } from "@/lib/auth-messages";
import { safeNextPath } from "@/lib/safe-path";

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const parsed = loginSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setLoading(true);
    const { error } = await createClient().auth.signInWithPassword(parsed.data);
    if (error) {
      setLoading(false);
      setError(authErrorMessage(error));
      return;
    }
    router.replace(safeNextPath(next) ?? "/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <Field id="email" label="El. pašto adresas" error={errors.email?.[0]}>
        <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" placeholder="vardas.pavarde@gimnazija.lt" autoFocus {...describedBy("email", errors.email?.[0])} />
      </Field>
      <Field id="password" label="Slaptažodis" error={errors.password?.[0]}>
        <PasswordInput id="password" name="password" autoComplete="current-password" {...describedBy("password", errors.password?.[0])} />
      </Field>
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-sm font-medium text-accent hover:text-accent-hover">
          Pamiršau slaptažodį
        </Link>
      </div>
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        Prisijungti
      </Button>
    </form>
  );
}
