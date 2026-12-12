"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { MailCheck } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Input, describedBy } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";
import { forgotSchema } from "@/lib/auth-schemas";
import { requestPasswordReset } from "../actions";

type Values = z.infer<typeof forgotSchema>;

export function ForgotForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(forgotSchema) });

  if (sentTo) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-6 text-center shadow-sm">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-success-soft text-success">
          <MailCheck className="size-6" aria-hidden />
        </div>
        <h2 className="font-display text-lg font-semibold">Patikrinkite el. paštą</h2>
        <p className="mt-2 text-sm text-muted">
          Jei paskyra su adresu <strong className="text-ink">{sentTo}</strong> egzistuoja, netrukus gausite nuorodą slaptažodžiui atkurti.
        </p>
        <ButtonLink href="/login" variant="secondary" className="mt-6 w-full">
          Grįžti į prisijungimą
        </ButtonLink>
      </div>
    );
  }

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={handleSubmit(async (values) => {
        setError(null);
        const res = await requestPasswordReset(values);
        if (res.ok) setSentTo(values.email);
        else setError(res.error);
      })}
    >
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <Field id="email" label="El. pašto adresas" error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" inputMode="email" autoFocus {...describedBy("email", errors.email?.message)} {...register("email")} />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
        Siųsti atkūrimo nuorodą
      </Button>
    </form>
  );
}
