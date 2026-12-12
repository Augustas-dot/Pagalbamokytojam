import { Bell, CalendarDays, Inbox, LayoutDashboard, Settings, Users } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import type { NavItem } from "@/components/layout/nav-link";
import { requireAdminPage } from "@/lib/auth";
import { getUnreadNotificationCount } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireAdminPage();
  const supabase = await createClient();
  const [settings, unread, newCount] = await Promise.all([
    getSettings(),
    getUnreadNotificationCount(profile.id),
    supabase.from("requests").select("id", { count: "exact", head: true }).eq("status", "new"),
  ]);

  const nav: NavItem[] = [
    { href: "/admin/dashboard", label: "Administravimo skydas", shortLabel: "Skydas", icon: <LayoutDashboard />, exact: true },
    { href: "/admin/requests", label: "Užklausos", icon: <Inbox />, badge: newCount.count ?? 0 },
    { href: "/admin/calendar", label: "Kalendorius", icon: <CalendarDays /> },
    { href: "/admin/teachers", label: "Mokytojai", icon: <Users /> },
    { href: "/admin/notifications", label: "Pranešimai", icon: <Bell />, badge: unread },
    { href: "/admin/settings", label: "Nustatymai", icon: <Settings /> },
  ];
  const bottom = nav.filter((n) => n.href !== "/admin/notifications");

  return (
    <AppShell
      profile={profile}
      settings={settings}
      nav={nav}
      bottomNav={bottom}
      homeHref="/admin/dashboard"
      notificationsHref="/admin/notifications"
      profileHref="/admin/settings#paskyra"
      unreadCount={unread}
      areaLabel="Administravimas"
    >
      {children}
    </AppShell>
  );
}
