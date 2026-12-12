"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, describedBy } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";
import { useToast } from "@/components/ui/toast";
import { PasswordInput } from "@/components/auth/password-input";
import { resetSchema } from "@/lib/auth-schemas";
import { updatePassword } from "../actions";

type Values = z.infer<typeof resetSchema>;

export function ResetForm() {
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(resetSchema) });

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={handleSubmit(async (values) => {
        setError(null);
        const res = await updatePassword(values);
        if (!res.ok) return setError(res.error);
        toast.show({ tone: "success", title: "Slaptažodis pakeistas" });
        router.replace(res.data.redirectTo);
        router.refresh();
      })}
    >
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <Field id="password" label="Naujas slaptažodis" required hint="Bent 8 simboliai, raidės ir skaičiai." error={errors.password?.message}>
        <PasswordInput id="password" autoComplete="new-password" autoFocus {...describedBy("password", errors.password?.message, true)} {...register("password")} />
      </Field>
      <Field id="confirm" label="Pakartokite slaptažodį" required error={errors.confirm?.message}>
        <PasswordInput id="confirm" autoComplete="new-password" {...describedBy("confirm", errors.confirm?.message)} {...register("confirm")} />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
        Išsaugoti slaptažodį
      </Button>
    </form>
  );
}
