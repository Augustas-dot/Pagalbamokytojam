import Link from "next/link";
import type { ReactNode } from "react";
import { LogOut, UserRound } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Brand } from "./brand";
import { BottomNav, SidebarNav, type NavItem } from "./nav-link";
import { NotificationBell } from "./notification-bell";
import { signOut } from "@/app/auth/actions";
import type { AppSettings, Profile } from "@/lib/types";

/**
 * Bendras prisijungusio naudotojo maketas: šoninė navigacija kompiuteryje,
 * viršutinė juosta ir apatinė navigacija telefone.
 */
export function AppShell({
  profile,
  settings,
  nav,
  bottomNav,
  primaryHref,
  homeHref,
  notificationsHref,
  profileHref,
  unreadCount,
  areaLabel,
  children,
}: {
  profile: Profile;
  settings: AppSettings;
  nav: NavItem[];
  bottomNav: NavItem[];
  primaryHref?: string;
  homeHref: string;
  notificationsHref: string;
  profileHref: string;
  unreadCount: number;
  areaLabel: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh lg:pl-[272px]">
      {/* Šoninė navigacija */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-[72px] items-center px-6">
          <Link href={homeHref} className="rounded-lg">
            <Brand name={settings.platform_name} logoUrl={settings.logo_url} subtitle={areaLabel} />
          </Link>
        </div>
        <nav aria-label="Pagrindinė navigacija" className="flex-1 overflow-y-auto px-4 py-4">
          <SidebarNav items={nav} />
        </nav>
        <div className="border-t border-border p-4">
          <div className="flex items-center gap-3 rounded-xl px-2 py-2">
            <Avatar name={profile.full_name} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{profile.full_name}</p>
              <p className="truncate text-xs text-muted">{profile.email}</p>
            </div>
          </div>
          <form action={signOut} className="mt-1">
            <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-2 transition-colors hover:bg-surface-3 hover:text-ink">
              <LogOut className="size-[18px] text-subtle" aria-hidden />
              Atsijungti
            </button>
          </form>
        </div>
      </aside>

      {/* Viršutinė juosta */}
      <header className="sticky top-0 z-20 border-b border-border/80 bg-bg/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:h-[72px] lg:px-10">
          <Link href={homeHref} className="rounded-lg lg:hidden">
            <Brand name={settings.platform_name} logoUrl={settings.logo_url} />
          </Link>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-1">
            <NotificationBell userId={profile.id} href={notificationsHref} initialCount={unreadCount} />
            <button
              type="button"
              popoverTarget="user-menu"
              className="ml-1 rounded-full p-0.5 transition-shadow hover:ring-4 hover:ring-surface-3"
            >
              <span className="sr-only">Paskyros meniu</span>
              <Avatar name={profile.full_name} />
            </button>
            <div
              id="user-menu"
              popover="auto"
              className="m-0 mt-2 w-64 rounded-2xl border border-border bg-surface p-2 text-ink shadow-lg open:animate-pop-in"
              style={{ inset: "auto", top: "calc(env(safe-area-inset-top) + 64px)", right: "16px", position: "fixed" }}
            >
              <div className="px-3 py-2.5">
                <p className="truncate text-sm font-semibold">{profile.full_name}</p>
                <p className="truncate text-xs text-muted">{profile.email}</p>
              </div>
              <div className="my-1 h-px bg-border" />
              <Link href={profileHref} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-ink-2 hover:bg-surface-3 hover:text-ink">
                <UserRound className="size-4 text-subtle" aria-hidden />
                Mano paskyra
              </Link>
              <form action={signOut}>
                <button type="submit" className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-ink-2 hover:bg-surface-3 hover:text-ink">
                  <LogOut className="size-4 text-subtle" aria-hidden />
                  Atsijungti
                </button>
              </form>
            </div>
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-4 pt-6 pb-32 sm:px-6 sm:pt-8 lg:px-10 lg:pb-16">
        {children}
      </main>

      <BottomNav items={bottomNav} primaryHref={primaryHref} />
    </div>
  );
}
