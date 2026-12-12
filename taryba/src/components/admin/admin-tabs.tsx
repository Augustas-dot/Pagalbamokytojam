"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const TABS = [
  { href: "/admin", label: "Apžvalga" },
  { href: "/admin/pending", label: "Laukiantys patvirtinimo" },
  { href: "/admin/members", label: "Visi nariai" },
  { href: "/admin/committees", label: "Komitetai" },
  { href: "/admin/roles", label: "Vaidmenys" },
  { href: "/admin/meetings", label: "Susirinkimai" },
  { href: "/admin/attendance", label: "Lankomumas" },
  { href: "/admin/statistics", label: "Statistikos" },
  { href: "/admin/activity", label: "Veiksmų istorija" },
  { href: "/admin/settings", label: "Sistemos nustatymai" },
];

export function AdminTabs({ pending }: { pending: number }) {
  const path = usePathname();
  return (
    <nav aria-label="Administravimo skyriai" className="-mx-4 mb-6 overflow-x-auto border-b border-border px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
      <ul className="flex min-w-max gap-1">
        {TABS.map((t) => {
          const active = t.href === "/admin" ? path === "/admin" : path.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px inline-flex h-10 items-center gap-1.5 border-b-2 px-3 text-sm font-medium transition-colors",
                  active ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink",
                )}
              >
                {t.label}
                {t.href === "/admin/pending" && pending > 0 ? (
                  <span className="rounded-full bg-warning px-1.5 text-[11px] leading-[18px] font-semibold text-white tabular-nums">{pending}</span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
