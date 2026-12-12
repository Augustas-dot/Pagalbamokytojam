import { CalendarHeart, FileText, HelpCircle, Laptop, LayoutTemplate, Music4 } from "lucide-react";
import type { RequestCategory } from "@/lib/types";
import { cn } from "@/lib/cn";

const ICONS = {
  music: Music4,
  event: CalendarHeart,
  computer: Laptop,
  software: LayoutTemplate,
  documents: FileText,
  other: HelpCircle,
} as const;

const TINTS: Record<RequestCategory, string> = {
  music: "bg-accent-soft text-accent",
  event: "bg-violet-soft text-violet",
  computer: "bg-info-soft text-info",
  software: "bg-success-soft text-success",
  documents: "bg-warning-soft text-warning",
  other: "bg-surface-3 text-ink-2",
};

export function CategoryIcon({ category, className, iconClassName, tinted = true }: { category: RequestCategory; className?: string; iconClassName?: string; tinted?: boolean }) {
  const Icon = ICONS[category];
  return (
    <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", tinted && TINTS[category], className)} aria-hidden>
      <Icon className={cn("size-5", iconClassName)} />
    </span>
  );
}

export function CategoryGlyph({ category, className }: { category: RequestCategory; className?: string }) {
  const Icon = ICONS[category];
  return <Icon className={className} aria-hidden />;
}
