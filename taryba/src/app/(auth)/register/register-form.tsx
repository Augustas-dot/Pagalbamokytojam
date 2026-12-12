"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, describedBy } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";
import { PasswordInput } from "@/components/auth/password-input";
import { createClient } from "@/lib/supabase/client";
import { fieldErrors, registerSchema } from "@/lib/auth-schemas";
import { authErrorMessage } from "@/lib/auth-messages";

export function RegisterForm({ domain }: { domain: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const parsed = registerSchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    const v = parsed.data;
    if (domain && v.email.split("@")[1] !== domain) {
      setErrors({ email: [`Naudokite gimnazijos el. paštą (@${domain})`] });
      return;
    }
    setErrors({});
    setLoading(true);
    const { data, error } = await createClient().auth.signUp({
      email: v.email,
      password: v.password,
      options: {
        // Vaidmuo ir būsena čia NEPERDUODAMI – duomenų bazė visada nustato „narys“ ir „laukia patvirtinimo“.
        data: { first_name: v.first_name, last_name: v.last_name, class_name: v.class_name },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/pending`,
      },
    });
    setLoading(false);
    if (error) {
      setError(authErrorMessage(error));
      return;
    }
    if (data.session) {
      router.replace("/pending");
      router.refresh();
      return;
    }
    setSentTo(v.email);
  }

  if (sentTo) {
    return (
      <div className="rounded-xl border border-border bg-surface-2 p-6 text-center animate-rise">
        <div className="mx-auto mb-3 grid size-11 place-items-center rounded-full bg-success-soft text-success">
          <MailCheck className="size-5" aria-hidden />
        </div>
        <h2 className="font-semibold">Patvirtinkite el. pašto adresą</h2>
        <p className="mt-2 text-sm text-muted">
          Į <strong className="text-ink">{sentTo}</strong> išsiuntėme nuorodą. Ją paspaudę pateiksite prašymą – tada jį peržiūrės administratorius.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <div className="grid grid-cols-2 gap-3">
        <Field id="first_name" label="Vardas" error={errors.first_name?.[0]} required>
          <Input id="first_name" name="first_name" autoComplete="given-name" {...describedBy("first_name", errors.first_name?.[0])} />
        </Field>
        <Field id="last_name" label="Pavardė" error={errors.last_name?.[0]} required>
          <Input id="last_name" name="last_name" autoComplete="family-name" {...describedBy("last_name", errors.last_name?.[0])} />
        </Field>
      </div>
      <Field id="email" label="Gimnazijos el. paštas" error={errors.email?.[0]} hint={domain ? `Tik @${domain} adresai` : undefined} required>
        <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" placeholder={domain ? `vardas@${domain}` : "vardas@gimnazija.lt"} {...describedBy("email", errors.email?.[0])} />
      </Field>
      <Field id="class_name" label="Klasė" error={errors.class_name?.[0]} hint="Pvz. 3A arba IIb" required>
        <Input id="class_name" name="class_name" autoComplete="off" maxLength={12} {...describedBy("class_name", errors.class_name?.[0])} />
      </Field>
      <Field id="password" label="Slaptažodis" error={errors.password?.[0]} hint="Bent 8 simboliai, raidės ir skaičiai" required>
        <PasswordInput id="password" name="password" autoComplete="new-password" {...describedBy("password", errors.password?.[0])} />
      </Field>
      <Field id="password_confirm" label="Pakartokite slaptažodį" error={errors.password_confirm?.[0]} required>
        <PasswordInput id="password_confirm" name="password_confirm" autoComplete="new-password" {...describedBy("password_confirm", errors.password_confirm?.[0])} />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        Pateikti prašymą
      </Button>
    </form>
  );
}
