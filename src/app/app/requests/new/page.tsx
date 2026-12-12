import type { Metadata } from "next";
import { RequestWizard } from "@/components/requests/wizard/request-wizard";
import { requireTeacherPage } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { isRequestCategory } from "@/lib/requests/categories";

export const metadata: Metadata = { title: "Nauja užklausa" };

export default async function NewRequestPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const [profile, settings, { category }] = await Promise.all([requireTeacherPage(), getSettings(), searchParams]);
  return (
    <RequestWizard
      key={category ?? "none"}
      userId={profile.id}
      maxBytes={settings.max_upload_mb * 1024 * 1024}
      initialCategory={category && isRequestCategory(category) ? category : null}
    />
  );
}
