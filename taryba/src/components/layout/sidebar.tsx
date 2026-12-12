"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  ClipboardCheck,
  LayoutDashboard,
  Layers,
  LogOut,
  Megaphone,
  Menu,
  ShieldCheck,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { signOut } from "@/server/auth";
import type { NavItem, NavKey } from "./nav";

const ICONS: Record<NavKey, typeof Layers> = {
  dashboard: LayoutDashboard,
  committees: Layers,
  members: Users,
  meetings: CalendarDays,
  attendance: ClipboardCheck,
  announcements: Megaphone,
  profile: UserRound,
  admin: ShieldCheck,
};

type Props = {
  items: NavItem[];
  isAdmin: boolean;
  pendingCount: number;
  user: { name: string; initials: string; role: string; committee: string | null };
};

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({ items, isAdmin, pendingCount, onNavigate }: Omit<Props, "user"> & { onNavigate?: () => void }) {
  const pathname = usePathname();
  const link = (item: NavItem, badge?: number) => {
    const Icon = ICONS[item.key];
    const active = isActive(pathname, item.href);
    return (
      <li key={item.key}>
        <Link
          href={item.href}
          onClick={onNavigate}
          aria-current={active ? "page" : undefined}
          className={cn(
            "group flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] font-medium transition-colors",
            active ? "bg-white/[0.08] text-white" : "text-sidebar-ink hover:bg-white/[0.05] hover:text-white",
          )}
        >
          <Icon className={cn("size-[18px] shrink-0", active ? "text-white" : "text-sidebar-muted group-hover:text-sidebar-ink")} aria-hidden />
          <span className="flex-1 truncate">{item.label}</span>
          {badge ? (
            <span className="rounded-full bg-amber-400 px-1.5 py-px text-[11px] font-semibold text-sidebar tabular-nums" aria-label={`${badge} laukia patvirtinimo`}>
              {badge}
            </span>
          ) : null}
        </Link>
      </li>
    );
  };
  return (
    <nav aria-label="Pagrindinė navigacija" className="flex-1 overflow-y-auto px-3 py-4">
      <ul className="space-y-0.5">{items.map((i) => link(i))}</ul>
      {isAdmin ? (
        <>
          <p className="mt-6 mb-2 px-3 text-[11px] font-semibold tracking-wider text-sidebar-muted uppercase">Administravimas</p>
          <ul className="space-y-0.5">{link({ key: "admin", href: "/admin", label: "Administratoriaus skydas" }, pendingCount)}</ul>
        </>
      ) : null}
    </nav>
  );
}

function Brand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-3 px-5 py-5">
      <span className="grid size-10 place-items-center rounded-full bg-white">
        <Image src="/logo.png" alt="" width={36} height={36} />
      </span>
      <span className="leading-tight">
        <span className="block text-[11px] text-sidebar-muted">VDU „Rasos“ gimnazija</span>
        <span className="block text-[15px] font-semibold text-white">Mokinių taryba</span>
      </span>
    </Link>
  );
}

function UserBox({ user }: { user: Props["user"] }) {
  return (
    <div className="border-t border-white/[0.07] p-3">
      <div className="flex items-center gap-3 rounded-lg px-2 py-2">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-semibold text-white" aria-hidden>
          {user.initials}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-white">{user.name}</p>
          <p className="truncate text-xs text-sidebar-muted">{user.committee ? `${user.role} · ${user.committee}` : user.role}</p>
        </div>
        <form action={signOut}>
          <button type="submit" className="grid size-8 place-items-center rounded-lg text-sidebar-muted hover:bg-white/[0.06] hover:text-white" aria-label="Atsijungti" title="Atsijungti">
            <LogOut className="size-4" aria-hidden />
          </button>
        </form>
      </div>
    </div>
  );
}

export function Sidebar(props: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  // Uždaryti meniu pasikeitus puslapiui
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      {/* Kompiuteris: fiksuota šoninė juosta */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col bg-sidebar lg:flex">
        <Brand />
        <NavLinks {...props} />
        <UserBox user={props.user} />
      </aside>

      {/* Telefonas / planšetė: viršutinė juosta + ištraukiamas meniu */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/[0.06] bg-sidebar px-3 lg:hidden">
        <Link href="/dashboard" className="flex items-center gap-2.5 px-1">
          <span className="grid size-8 place-items-center rounded-full bg-white">
            <Image src="/logo.png" alt="" width={28} height={28} />
          </span>
          <span className="text-[15px] font-semibold text-white">Mokinių taryba</span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="relative grid size-10 place-items-center rounded-lg text-white hover:bg-white/10"
          aria-label="Atidaryti meniu"
          aria-expanded={open}
          aria-controls="mobile-nav"
        >
          <Menu className="size-5" aria-hidden />
          {props.pendingCount > 0 ? <span className="absolute top-2 right-2 size-2 rounded-full bg-amber-400" aria-hidden /> : null}
        </button>
      </header>

      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Meniu" id="mobile-nav">
          <div className="absolute inset-0 bg-black/50 animate-fade-in" onClick={() => setOpen(false)} aria-hidden />
          <div className="absolute inset-y-0 left-0 flex w-[min(86vw,320px)] flex-col bg-sidebar shadow-lg animate-drawer">
            <div className="flex items-center justify-between pr-3">
              <Brand />
              <button type="button" onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-lg text-sidebar-ink hover:bg-white/10" aria-label="Uždaryti meniu">
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <NavLinks {...props} onNavigate={() => setOpen(false)} />
            <UserBox user={props.user} />
          </div>
        </div>
      ) : null}
    </>
  );
}
