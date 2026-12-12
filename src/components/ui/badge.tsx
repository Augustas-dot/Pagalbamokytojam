import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { Tone } from "@/lib/status";

const tones: Record<Tone, string> = {
  neutral: "bg-surface-3 text-ink-2 ring-border",
  muted: "bg-surface-3 text-muted ring-border",
  info: "bg-info-soft text-info ring-[#cfe1f3]",
  accent: "bg-accent-soft text-accent ring-[#d5def8]",
  warning: "bg-warning-soft text-warning ring-[#f4dfb8]",
  success: "bg-success-soft text-success ring-[#cbe7d8]",
  danger: "bg-danger-soft text-danger ring-[#f5cbd1]",
  violet: "bg-violet-soft text-violet ring-[#dcd5f4]",
};

const dots: Record<Tone, string> = {
  neutral: "bg-ink-2",
  muted: "bg-subtle",
  info: "bg-info",
  accent: "bg-accent",
  warning: "bg-[#d48a1a]",
  success: "bg-success",
  danger: "bg-danger",
  violet: "bg-violet",
};

export function Badge({ tone = "neutral", children, dot, className, size = "md" }: { tone?: Tone; children: ReactNode; dot?: boolean; className?: string; size?: "sm" | "md" }) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-full font-medium whitespace-nowrap ring-1 ring-inset",
        size === "sm" ? "px-2 py-0.5 text-[0.72rem]" : "px-2.5 py-1 text-xs",
        tones[tone],
        className,
      )}
    >
      {dot ? <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", dots[tone])} /> : null}
      <span className="truncate">{children}</span>
    </span>
  );
}
