import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ProfileForm, PasswordForm } from "@/components/profile/profile-forms";
import { requireTeacherPage } from "@/lib/auth";
import { isEmailConfigured } from "@/lib/email";
import { getSettings } from "@/lib/settings";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Mano paskyra" };

export default async function TeacherProfilePage() {
  const [profile, settings] = await Promise.all([requireTeacherPage(), getSettings()]);
  return (
    <>
      <PageHeader title="Mano paskyra" description={`Paskyra sukurta ${formatDate(profile.created_at)}.`} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <ProfileForm fullName={profile.full_name} email={profile.email} emailNotifications={profile.email_notifications} emailConfigured={isEmailConfigured()} />
          <PasswordForm />
        </div>
        <aside>
          <Card>
            <CardHeader title="Privatumas" icon={<ShieldCheck className="size-5" />} />
            <CardBody className="space-y-3 text-sm text-muted">
              <p>Jūsų užklausas, failus ir žinutes mato tik platformos administratorius. Kiti mokytojai jų nemato.</p>
              <p>
                Jei norite, kad jūsų duomenys būtų ištrinti, parašykite administratoriui{settings.support_email ? (
                  <>
                    {" "}
                    adresu{" "}
                    <a className="font-medium text-accent" href={`mailto:${settings.support_email}`}>
                      {settings.support_email}
                    </a>
                  </>
                ) : null}
                .
              </p>
              <div className="flex flex-col gap-1.5 pt-1">
                <Link href="/privacy" className="font-medium text-accent hover:underline">
                  Privatumo politika
                </Link>
                <Link href="/terms" className="font-medium text-accent hover:underline">
                  Naudojimosi taisyklės
                </Link>
              </div>
            </CardBody>
          </Card>
        </aside>
      </div>
    </>
  );
}
