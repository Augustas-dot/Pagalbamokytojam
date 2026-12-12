import Link from "next/link";
import { cn } from "@/lib/cn";

/** Nuorodų perjungiklis (rodinio / filtro pasirinkimas per URL). */
export function Segmented({ items, label }: { items: { href: string; label: React.ReactNode; active: boolean }[]; label: string }) {
  return (
    <nav aria-label={label} className="inline-flex rounded-lg border border-border bg-surface-3 p-0.5">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          aria-current={i.active ? "page" : undefined}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium transition-colors",
            i.active ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink",
          )}
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
