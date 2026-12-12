"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type NavItem = {
  href: string;
  label: string;
  shortLabel?: string;
  icon: ReactNode;
  exact?: boolean;
  exclude?: string[];
  badge?: number;
};

export function isActive(pathname: string, item: Pick<NavItem, "href" | "exact" | "exclude">) {
  if (item.exclude?.some((e) => pathname === e || pathname.startsWith(`${e}/`))) return false;
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function SidebarNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <ul className="space-y-0.5">
      {items.map((item) => {
        const active = isActive(pathname, item);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.92rem] font-medium transition-colors [&_svg]:size-[18px]",
                active ? "bg-accent-soft text-accent" : "text-ink-2 hover:bg-surface-3 hover:text-ink",
              )}
            >
              <span className={cn(active ? "text-accent" : "text-subtle group-hover:text-ink-2")}>{item.icon}</span>
              <span className="flex-1">{item.label}</span>
              {item.badge ? (
                <span className="min-w-5 rounded-full bg-accent px-1.5 py-0.5 text-center text-[0.7rem] font-semibold text-white">{item.badge > 99 ? "99+" : item.badge}</span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Apatinė navigacija telefonuose. `primaryHref` – išskirtas centrinis veiksmas. */
export function BottomNav({ items, primaryHref }: { items: NavItem[]; primaryHref?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Pagrindinė navigacija" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
      <ul className="mx-auto flex max-w-lg items-stretch justify-around px-1">
        {items.map((item) => {
          const active = isActive(pathname, item);
          const primary = item.href === primaryHref;
          return (
            <li key={item.href} className="flex flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-[60px] flex-1 flex-col items-center justify-center gap-1 rounded-xl text-[0.68rem] font-medium transition-colors",
                  active ? "text-accent" : "text-muted hover:text-ink",
                )}
              >
                {primary ? (
                  <span className="flex size-10 items-center justify-center rounded-2xl bg-accent text-white shadow-md [&_svg]:size-5">{item.icon}</span>
                ) : (
                  <span className="relative [&_svg]:size-[21px]">
                    {item.icon}
                    {item.badge ? <span className="absolute -top-1 -right-1.5 size-2.5 rounded-full border-2 border-surface bg-danger" aria-hidden /> : null}
                  </span>
                )}
                <span className={cn(primary && "sr-only")}>{item.shortLabel ?? item.label}</span>
                {item.badge ? <span className="sr-only">({item.badge} nauji)</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
