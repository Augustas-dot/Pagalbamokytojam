import { Bell, Home, Inbox, Plus, UserRound } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import type { NavItem } from "@/components/layout/nav-link";
import { requireTeacherPage } from "@/lib/auth";
import { getUnreadNotificationCount } from "@/lib/queries";
import { getSettings } from "@/lib/settings";

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireTeacherPage();
  const [settings, unread] = await Promise.all([getSettings(), getUnreadNotificationCount(profile.id)]);

  const nav: NavItem[] = [
    { href: "/app/dashboard", label: "Pagrindinis", icon: <Home />, exact: true },
    { href: "/app/requests", label: "Mano užklausos", shortLabel: "Užklausos", icon: <Inbox />, exclude: ["/app/requests/new"] },
    { href: "/app/requests/new", label: "Pateikti užklausą", shortLabel: "Nauja", icon: <Plus />, exact: true },
    { href: "/app/notifications", label: "Pranešimai", icon: <Bell />, badge: unread },
    { href: "/app/profile", label: "Mano paskyra", shortLabel: "Paskyra", icon: <UserRound /> },
  ];

  return (
    <AppShell
      profile={profile}
      settings={settings}
      nav={nav}
      bottomNav={nav}
      primaryHref="/app/requests/new"
      homeHref="/app/dashboard"
      notificationsHref="/app/notifications"
      profileHref="/app/profile"
      unreadCount={unread}
      areaLabel="Mokytojo aplinka"
    >
      {children}
    </AppShell>
  );
}
