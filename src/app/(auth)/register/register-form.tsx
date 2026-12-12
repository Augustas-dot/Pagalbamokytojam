"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Input, describedBy } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";
import { PasswordInput } from "@/components/auth/password-input";
import { AcceptTerms } from "@/components/auth/accept-terms";
import { registerSchema } from "@/lib/auth-schemas";
import { register as registerAction } from "../actions";

type Values = z.input<typeof registerSchema>;

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError: setFieldError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(registerSchema) });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    const res = await registerAction(values);
    if (!res.ok) {
      setError(res.error);
      Object.entries(res.fieldErrors ?? {}).forEach(([k, v]) => v?.[0] && setFieldError(k as keyof Values, { message: v[0] }));
      return;
    }
    router.replace(res.data.redirectTo);
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <Field id="full_name" label="Vardas ir pavardė" required error={errors.full_name?.message}>
        <Input id="full_name" autoComplete="name" {...describedBy("full_name", errors.full_name?.message)} {...register("full_name")} />
      </Field>
      <Field id="email" label="El. pašto adresas" required error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" inputMode="email" {...describedBy("email", errors.email?.message)} {...register("email")} />
      </Field>
      <Field id="password" label="Slaptažodis" required hint="Bent 8 simboliai, raidės ir skaičiai." error={errors.password?.message}>
        <PasswordInput id="password" autoComplete="new-password" {...describedBy("password", errors.password?.message, true)} {...register("password")} />
      </Field>
      <Field id="confirm" label="Pakartokite slaptažodį" required error={errors.confirm?.message}>
        <PasswordInput id="confirm" autoComplete="new-password" {...describedBy("confirm", errors.confirm?.message)} {...register("confirm")} />
      </Field>
      <AcceptTerms registration={register("accept")} error={errors.accept?.message} />
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
        Sukurti paskyrą
      </Button>
    </form>
  );
}
