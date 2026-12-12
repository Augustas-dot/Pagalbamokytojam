import type { Metadata } from "next";
import { Settings } from "lucide-react";
import { getSettings, profileNames } from "@/lib/data";
import { formatDateTime, fullName } from "@/lib/format";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SettingsForm } from "@/components/admin/settings-form";

export const metadata: Metadata = { title: "Sistemos nustatymai" };

export default async function SettingsPage() {
  const s = await getSettings();
  if (!s) return <Card><EmptyState icon={Settings} title="Nustatymų nepavyko įkelti" /></Card>;
  const names = await profileNames([s.updated_by]);
  return (
    <Card className="max-w-3xl">
      <CardHeader
        title="Sistemos nustatymai"
        description={s.updated_by ? `Paskutinį kartą keitė ${fullName(names.get(s.updated_by))}, ${formatDateTime(s.updated_at)}` : undefined}
      />
      <CardBody className="p-5 sm:p-6">
        <SettingsForm defaults={{ registration_open: s.registration_open, allowed_email_domain: s.allowed_email_domain, school_year_start: s.school_year_start, attendance_goal: s.attendance_goal }} />
      </CardBody>
    </Card>
  );
}
