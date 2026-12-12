import type { Profile } from "@/lib/types";
import { can } from "@/lib/roles";

export type NavKey = "dashboard" | "committees" | "members" | "meetings" | "attendance" | "announcements" | "profile" | "admin";

export type NavItem = { key: NavKey; href: string; label: string };

/** Navigacija rodoma tik pagal vaidmens teises. */
export function navFor(p: Profile): NavItem[] {
  const items: (NavItem | false)[] = [
    { key: "dashboard", href: "/dashboard", label: "Pagrindinis skydas" },
    { key: "committees", href: "/committees", label: can.viewAllCommittees(p) ? "Komitetai" : "Mano komitetas" },
    can.viewMembers(p) && { key: "members", href: "/members", label: "Nariai" },
    { key: "meetings", href: "/meetings", label: "Susirinkimai" },
    { key: "attendance", href: "/attendance", label: can.viewStats(p) ? "Lankomumas" : "Mano lankomumas" },
    { key: "announcements", href: "/announcements", label: "Pranešimai" },
    { key: "profile", href: "/profile", label: "Mano profilis" },
  ];
  return items.filter(Boolean) as NavItem[];
}
