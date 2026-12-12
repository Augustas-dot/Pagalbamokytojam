import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { NotificationList } from "@/components/notifications/notification-list";
import { requireAdminPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Pranešimai" };

export default async function AdminNotificationsPage() {
  const profile = await requireAdminPage();
  const supabase = await createClient();
  const { data } = await supabase.from("notifications").select("*").eq("user_id", profile.id).order("created_at", { ascending: false }).limit(100);
  return (
    <>
      <PageHeader title="Pranešimai" description="Naujos užklausos, mokytojų žinutės, pakeitimų prašymai ir priminimai." />
      <NotificationList items={data ?? []} />
    </>
  );
}
