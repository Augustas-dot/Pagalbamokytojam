"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { Eraser, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, describedBy } from "@/components/ui/field";
import { Switch } from "@/components/ui/choice-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { purgeExpiredFiles, updateSettings } from "@/server/actions/admin";
import type { AppSettings } from "@/lib/types";

type Values = {
  platform_name: string;
  tagline: string;
  logo_url: string;
  support_email: string;
  organization_name: string;
  max_upload_mb: number;
  file_retention_days: string;
  request_prefix: string;
};

export function SettingsForm({ settings }: { settings: AppSettings }) {
  const router = useRouter();
  const toast = useToast();
  const [allowRegistration, setAllowRegistration] = useState(settings.allow_registration);
  const [requireApproval, setRequireApproval] = useState(settings.require_approval);
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    defaultValues: {
      platform_name: settings.platform_name,
      tagline: settings.tagline,
      logo_url: settings.logo_url ?? "",
      support_email: settings.support_email ?? "",
      organization_name: settings.organization_name ?? "",
      max_upload_mb: settings.max_upload_mb,
      file_retention_days: settings.file_retention_days?.toString() ?? "",
      request_prefix: settings.request_prefix,
    },
  });
  const logo = useWatch({ control, name: "logo_url" });

  const err = (k: keyof Values) => errors[k]?.message;

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={handleSubmit(async (v) => {
        const res = await updateSettings({
          ...v,
          request_prefix: v.request_prefix.toUpperCase(),
          max_upload_mb: Number(v.max_upload_mb),
          file_retention_days: v.file_retention_days.trim() === "" ? null : Number(v.file_retention_days),
          allow_registration: allowRegistration,
          require_approval: requireApproval,
        });
        if (!res.ok) {
          for (const [k, msgs] of Object.entries(res.fieldErrors ?? {})) {
            if (msgs?.[0]) setError(k as keyof Values, { message: msgs[0] });
          }
          return toast.show({ tone: "error", title: res.error });
        }
        toast.show({ tone: "success", title: res.message ?? "Išsaugota" });
        router.refresh();
      })}
    >
      <Card>
        <CardHeader title="Prekės ženklas" description="Pavadinimas ir logotipas rodomi visoje platformoje ir el. laiškuose." />
        <CardBody className="grid gap-5 sm:grid-cols-2">
          <Field id="platform_name" label="Platformos pavadinimas" required error={err("platform_name")}>
            <Input id="platform_name" maxLength={60} {...describedBy("platform_name", err("platform_name"))} {...register("platform_name")} />
          </Field>
          <Field id="organization_name" label="Organizacija (mokykla)" optional error={err("organization_name")}>
            <Input id="organization_name" maxLength={160} {...register("organization_name")} />
          </Field>
          <Field id="tagline" label="Šūkis" optional error={err("tagline")} className="sm:col-span-2">
            <Input id="tagline" maxLength={160} {...register("tagline")} />
          </Field>
          <Field id="logo_url" label="Logotipo adresas (https://)" optional hint="Kvadratinis PNG arba SVG. Paliktas tuščias – rodomas numatytasis ženklas." error={err("logo_url")}>
            <Input id="logo_url" type="url" inputMode="url" placeholder="https://…" {...describedBy("logo_url", err("logo_url"), true)} {...register("logo_url")} />
          </Field>
          <div className="flex items-end">
            {logo && /^https:\/\//.test(logo) ? (
              <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-2 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={logo} alt="Logotipo peržiūra" className="size-10 rounded-lg object-contain" referrerPolicy="no-referrer" />
                <span className="text-xs text-muted">Peržiūra</span>
              </div>
            ) : null}
          </div>
          <Field id="support_email" label="Pagalbos el. paštas" optional hint="Rodomas mokytojams ir privatumo politikoje." error={err("support_email")}>
            <Input id="support_email" type="email" {...describedBy("support_email", err("support_email"), true)} {...register("support_email")} />
          </Field>
          <Field id="request_prefix" label="Užklausų numerio priešdėlis" hint="Pvz., PG → PG-2026-0001" error={err("request_prefix")}>
            <Input id="request_prefix" maxLength={6} className="uppercase" {...describedBy("request_prefix", err("request_prefix"), true)} {...register("request_prefix")} />
          </Field>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Registracija" description="Kas gali susikurti paskyrą. Administratoriaus paskyrų per registraciją sukurti neįmanoma." />
        <CardBody className="space-y-4">
          <div className="rounded-xl border border-border bg-surface-2 p-4">
            <Switch
              id="allow_registration"
              checked={allowRegistration}
              onChange={setAllowRegistration}
              label="Leisti savarankišką registraciją"
              description={allowRegistration ? "Mokytojai gali užsiregistruoti puslapyje /register." : "Tik pagal pakvietimą (rekomenduojama)."}
            />
          </div>
          <div className="rounded-xl border border-border bg-surface-2 p-4">
            <Switch
              id="require_approval"
              checked={requireApproval}
              onChange={setRequireApproval}
              label="Naujas paskyras tvirtina administratorius"
              description="Užsiregistravę mokytojai negalės pateikti užklausų, kol nepatvirtinsite paskyros (taikoma savarankiškai registracijai)."
            />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Failai ir duomenų saugojimas" />
        <CardBody className="grid gap-5 sm:grid-cols-2">
          <Field id="max_upload_mb" label="Didžiausias failo dydis (MB)" hint="Taikoma ir saugyklos lygiu. Negali viršyti Supabase projekto bendros ribos." error={err("max_upload_mb")}>
            <Input id="max_upload_mb" type="number" min={1} max={5000} {...describedBy("max_upload_mb", err("max_upload_mb"), true)} {...register("max_upload_mb", { valueAsNumber: true })} />
          </Field>
          <Field
            id="file_retention_days"
            label="Failų saugojimas po užbaigimo (dienos)"
            optional
            hint="Tuščia – failai saugomi neribotai. Pasibaigus terminui failai ištrinami, užklausos įrašas lieka."
            error={err("file_retention_days")}
          >
            <Input id="file_retention_days" type="number" min={30} max={3650} {...describedBy("file_retention_days", err("file_retention_days"), true)} {...register("file_retention_days")} />
          </Field>
        </CardBody>
      </Card>

      <div className="sticky bottom-20 z-10 flex justify-end lg:bottom-4">
        <Button type="submit" size="lg" loading={isSubmitting} className="shadow-lg">
          <Save className="size-4" aria-hidden />
          Išsaugoti nustatymus
        </Button>
      </div>
    </form>
  );
}

export function PurgeFilesButton({ retentionDays }: { retentionDays: number | null }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <>
      <Button variant="secondary" className="h-auto min-h-11 w-full py-2 whitespace-normal" onClick={() => setOpen(true)} disabled={!retentionDays}>
        <Eraser className="size-4" aria-hidden />
        Išvalyti pasibaigusio termino failus
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Išvalyti senus failus?"
        description={`Bus negrįžtamai ištrinti užklausų, užbaigtų ar atšauktų daugiau nei prieš ${retentionDays} d., failai ir rezultatai. Užklausų įrašai ir žinutės išliks.`}
        confirmLabel="Išvalyti"
        tone="danger"
        loading={pending}
        onConfirm={() =>
          start(async () => {
            const res = await purgeExpiredFiles();
            if (!res.ok) return toast.show({ tone: "error", title: res.error });
            toast.show({ tone: "success", title: `Išvalyta: ${res.data.files} failų iš ${res.data.requests} užklausų` });
            setOpen(false);
            router.refresh();
          })
        }
      />
    </>
  );
}
