"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Switch } from "@/components/ui/choice-card";
import { Field, Input, describedBy } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { PasswordInput } from "@/components/auth/password-input";
import { fullNameSchema, passwordSchema } from "@/lib/auth-schemas";
import { changePassword, updateProfile } from "@/server/actions/profile";

const profileSchema = z.object({ full_name: fullNameSchema });

export function ProfileForm({ fullName, email, emailNotifications, emailConfigured }: { fullName: string; email: string; emailNotifications: boolean; emailConfigured: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [notify, setNotify] = useState(emailNotifications);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<z.infer<typeof profileSchema>>({ resolver: zodResolver(profileSchema), defaultValues: { full_name: fullName } });

  return (
    <Card>
      <CardHeader title="Asmeninė informacija" description="Renkame tik darbui būtinus duomenis." />
      <CardBody>
        <form
          noValidate
          className="space-y-5"
          onSubmit={handleSubmit(async (values) => {
            const res = await updateProfile({ ...values, email_notifications: notify });
            if (!res.ok) return toast.show({ tone: "error", title: res.error });
            toast.show({ tone: "success", title: res.message ?? "Išsaugota" });
            router.refresh();
          })}
        >
          <Field id="full_name" label="Vardas ir pavardė" required error={errors.full_name?.message}>
            <Input id="full_name" autoComplete="name" {...describedBy("full_name", errors.full_name?.message)} {...register("full_name")} />
          </Field>
          <Field id="email" label="El. pašto adresas" hint="El. pašto adresą gali pakeisti administratorius.">
            <Input id="email" value={email} readOnly disabled />
          </Field>
          <div className="rounded-xl border border-border bg-surface-2 p-4">
            <Switch
              id="email_notifications"
              checked={notify}
              onChange={setNotify}
              label="El. pašto pranešimai"
              description={emailConfigured ? "Gauti el. laišką, kai pasikeičia užklausos būsena ar gaunate atsakymą." : "Šiuo metu el. laiškai platformoje nesiunčiami – pranešimus matysite platformoje."}
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" loading={isSubmitting} disabled={!isDirty && notify === emailNotifications}>
              Išsaugoti
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

const passwordFormSchema = z
  .object({ current: z.string().min(1, "Įveskite dabartinį slaptažodį"), password: passwordSchema, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Slaptažodžiai nesutampa" });

export function PasswordForm() {
  const toast = useToast();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof passwordFormSchema>>({ resolver: zodResolver(passwordFormSchema) });

  return (
    <Card>
      <CardHeader title="Slaptažodis" description="Rekomenduojame naudoti ilgą, unikalų slaptažodį." />
      <CardBody>
        <form
          noValidate
          className="space-y-5"
          onSubmit={handleSubmit(async (values) => {
            const res = await changePassword(values);
            if (!res.ok) {
              Object.entries(res.fieldErrors ?? {}).forEach(([k, v]) => v?.[0] && setError(k as "current", { message: v[0] }));
              return toast.show({ tone: "error", title: res.error });
            }
            reset({ current: "", password: "", confirm: "" });
            toast.show({ tone: "success", title: res.message ?? "Slaptažodis pakeistas" });
          })}
        >
          <Field id="current" label="Dabartinis slaptažodis" required error={errors.current?.message}>
            <PasswordInput id="current" autoComplete="current-password" {...describedBy("current", errors.current?.message)} {...register("current")} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="new_password" label="Naujas slaptažodis" required error={errors.password?.message} hint="Bent 8 simboliai, raidės ir skaičiai.">
              <PasswordInput id="new_password" autoComplete="new-password" {...describedBy("new_password", errors.password?.message, true)} {...register("password")} />
            </Field>
            <Field id="confirm_password" label="Pakartokite" required error={errors.confirm?.message}>
              <PasswordInput id="confirm_password" autoComplete="new-password" {...describedBy("confirm_password", errors.confirm?.message)} {...register("confirm")} />
            </Field>
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="secondary" loading={isSubmitting}>
              Pakeisti slaptažodį
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
