import type { Metadata } from "next";
import { CheckCircle2, CircleSlash, HardDrive, Server } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { SettingsForm, PurgeFilesButton } from "@/components/admin/settings-form";
import { ProfileForm, PasswordForm } from "@/components/profile/profile-forms";
import { requireAdminPage } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { isEmailConfigured } from "@/lib/email";
import { serverEnv } from "@/lib/server-env";
import { createClient } from "@/lib/supabase/server";
import { formatFileSize } from "@/lib/format";

export const metadata: Metadata = { title: "Nustatymai" };

function StatusRow({ ok, label, detail }: { ok: boolean; label: string; detail: string }) {
  return (
    <li className="flex gap-3">
      {ok ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden /> : <CircleSlash className="mt-0.5 size-5 shrink-0 text-subtle" aria-hidden />}
      <div>
        <p className="text-sm font-medium text-ink">
          {label}: <span className={ok ? "text-success" : "text-muted"}>{ok ? "veikia" : "neįjungta"}</span>
        </p>
        <p className="text-xs text-muted">{detail}</p>
      </div>
    </li>
  );
}

export default async function SettingsPage() {
  const [profile, settings] = await Promise.all([requireAdminPage(), getSettings()]);
  const supabase = await createClient();
  const [{ data: files }, { data: deliverables }] = await Promise.all([
    supabase.from("request_files").select("file_size"),
    supabase.from("deliverables").select("file_size"),
  ]);
  const sum = (rows: { file_size: number }[] | null) => (rows ?? []).reduce((s, r) => s + Number(r.file_size), 0);
  const emailOk = isEmailConfigured();
  const cronOk = serverEnv().cronSecret.length >= 16;

  return (
    <>
      <PageHeader title="Nustatymai" description="Platformos pavadinimas, registracija, failai ir jūsų paskyra." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <SettingsForm settings={settings} />
        </div>
        <aside className="space-y-6">
          <Card>
            <CardHeader title="Sistemos būsena" icon={<Server className="size-5" />} />
            <CardBody className="pt-2">
              <ul className="space-y-3">
                <StatusRow ok label="Pranešimai platformoje" detail="Rodomi realiu laiku varpelio meniu." />
                <StatusRow ok={emailOk} label="El. laiškai" detail={emailOk ? "Siunčiami per sukonfigūruotą SMTP serverį." : "Nustatykite SMTP_HOST ir kitus SMTP_* kintamuosius serveryje."} />
                <StatusRow ok={cronOk} label="Periodinė priežiūra" detail={cronOk ? "/api/cron/maintenance apsaugotas CRON_SECRET." : "Nustatykite CRON_SECRET (≥16 simb.) ir suplanuokite iškvietimą."} />
              </ul>
              <p className="mt-4 text-xs text-muted">Renginių priminimai siunčiami kasdien per duomenų bazės planuoklį (pg_cron).</p>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Saugykla" icon={<HardDrive className="size-5" />} />
            <CardBody className="space-y-3 pt-2 text-sm">
              <dl className="space-y-2">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Mokytojų failai</dt>
                  <dd className="font-medium tabular-nums">
                    {formatFileSize(sum(files))} · {(files ?? []).length}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Rezultatai</dt>
                  <dd className="font-medium tabular-nums">
                    {formatFileSize(sum(deliverables))} · {(deliverables ?? []).length}
                  </dd>
                </div>
              </dl>
              <p className="text-xs text-muted">Failai laikomi privačiuose segmentuose; atsisiunčiami tik per trumpai galiojančias nuorodas.</p>
              <PurgeFilesButton retentionDays={settings.file_retention_days} />
              {!settings.file_retention_days ? <p className="text-xs text-muted">Norėdami valyti, nustatykite saugojimo trukmę.</p> : null}
            </CardBody>
          </Card>
        </aside>
      </div>

      <section id="paskyra" aria-labelledby="account-heading" className="mt-10 scroll-mt-24">
        <h2 id="account-heading" className="mb-4 font-display text-xl font-bold tracking-[-0.02em]">
          Mano paskyra
        </h2>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ProfileForm fullName={profile.full_name} email={profile.email} emailNotifications={profile.email_notifications} emailConfigured={emailOk} />
          <PasswordForm />
        </div>
      </section>
    </>
  );
}
