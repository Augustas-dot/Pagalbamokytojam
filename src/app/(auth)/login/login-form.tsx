"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Input, describedBy } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";
import { PasswordInput } from "@/components/auth/password-input";
import { loginSchema } from "@/lib/auth-schemas";
import { signIn } from "../actions";

type Values = z.infer<typeof loginSchema>;

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    const res = await signIn(values, next);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.replace(res.data.redirectTo);
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <Field id="email" label="El. pašto adresas" error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" inputMode="email" placeholder="vardas@mokykla.lt" autoFocus {...describedBy("email", errors.email?.message)} {...register("email")} />
      </Field>
      <Field id="password" label="Slaptažodis" error={errors.password?.message}>
        <PasswordInput id="password" autoComplete="current-password" {...describedBy("password", errors.password?.message)} {...register("password")} />
      </Field>
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-sm font-medium text-accent hover:text-accent-hover">
          Pamiršote slaptažodį?
        </Link>
      </div>
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
        Prisijungti
      </Button>
    </form>
  );
}
