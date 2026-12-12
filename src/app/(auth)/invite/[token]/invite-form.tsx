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
import { inviteAcceptSchema } from "@/lib/auth-schemas";
import { acceptInvitation } from "../../actions";

type Values = z.input<typeof inviteAcceptSchema>;

export function InviteForm({ token, email, fullName }: { token: string; email: string; fullName: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(inviteAcceptSchema), defaultValues: { token, full_name: fullName } });

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={handleSubmit(async (values) => {
        setError(null);
        const res = await acceptInvitation(values);
        if (!res.ok) return setError(res.error);
        router.replace(res.data.redirectTo);
        router.refresh();
      })}
    >
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <input type="hidden" {...register("token")} />
      <Field id="email" label="El. pašto adresas" hint="Šiuo adresu jungsitės prie platformos.">
        <Input id="email" value={email} readOnly disabled />
      </Field>
      <Field id="full_name" label="Vardas ir pavardė" required error={errors.full_name?.message}>
        <Input id="full_name" autoComplete="name" {...describedBy("full_name", errors.full_name?.message)} {...register("full_name")} />
      </Field>
      <Field id="password" label="Sukurkite slaptažodį" required hint="Bent 8 simboliai, raidės ir skaičiai." error={errors.password?.message}>
        <PasswordInput id="password" autoComplete="new-password" {...describedBy("password", errors.password?.message, true)} {...register("password")} />
      </Field>
      <Field id="confirm" label="Pakartokite slaptažodį" required error={errors.confirm?.message}>
        <PasswordInput id="confirm" autoComplete="new-password" {...describedBy("confirm", errors.confirm?.message)} {...register("confirm")} />
      </Field>
      <AcceptTerms registration={register("accept")} error={errors.accept?.message} />
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
        Sukurti paskyrą ir prisijungti
      </Button>
    </form>
  );
}
