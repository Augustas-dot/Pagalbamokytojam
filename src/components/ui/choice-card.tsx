"use client";

import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Pasirinkimo kortelė (žymimasis langelis arba radijo mygtukas).
 * Naudoja tikrą <input>, todėl veikia klaviatūra ir ekrano skaitytuvai.
 */
export function ChoiceCard({
  type = "checkbox",
  name,
  value,
  checked,
  onChange,
  title,
  description,
  icon,
  compact,
  disabled,
}: {
  type?: "checkbox" | "radio";
  name: string;
  value: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  compact?: boolean;
  disabled?: boolean;
}) {
  return (
    <label
      className={cn(
        "group relative flex cursor-pointer items-start gap-3 rounded-xl border bg-surface text-left transition-[border-color,background,box-shadow] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[var(--accent-ring)]",
        compact ? "px-3.5 py-3" : "px-4 py-3.5",
        checked ? "border-accent bg-accent-soft/60 shadow-[0_0_0_1px_var(--accent)]" : "border-border hover:border-border-strong hover:bg-surface-2",
        disabled && "pointer-events-none opacity-50",
      )}
    >
      <input type={type} name={name} value={value} checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      {icon ? (
        <span className={cn("mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors [&_svg]:size-[18px]", checked ? "bg-accent text-white" : "bg-surface-3 text-ink-2")}>{icon}</span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block text-[0.92rem] leading-snug font-medium text-ink">{title}</span>
        {description ? <span className="mt-0.5 block text-[0.8rem] leading-snug text-muted">{description}</span> : null}
      </span>
      <span
        aria-hidden
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center border transition-colors",
          type === "radio" ? "rounded-full" : "rounded-md",
          checked ? "border-accent bg-accent text-white" : "border-border-strong bg-surface",
        )}
      >
        {checked ? type === "radio" ? <span className="size-2 rounded-full bg-white" /> : <Check className="size-3.5" strokeWidth={3} /> : null}
      </span>
    </label>
  );
}

/** Kompaktiškas segmentuotas pasirinkimas (radijo grupė). */
export function Segmented<T extends string>({
  name,
  value,
  onChange,
  options,
  label,
}: {
  name: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <label
            key={o.value}
            className={cn(
              "cursor-pointer rounded-full border px-3.5 py-2 text-sm font-medium transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[var(--accent-ring)]",
              active ? "border-accent bg-accent text-white" : "border-border bg-surface text-ink-2 hover:border-border-strong hover:bg-surface-2",
            )}
          >
            <input type="radio" className="sr-only" name={name} value={o.value} checked={active} onChange={() => onChange(o.value)} />
            {o.label}
          </label>
        );
      })}
    </div>
  );
}

export function Switch({ checked, onChange, label, description, id }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; description?: ReactNode; id: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
        </label>
        {description ? <p className="mt-0.5 text-sm text-muted">{description}</p> : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn("relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors", checked ? "bg-accent" : "bg-border-strong")}
      >
        <span className={cn("inline-block size-5 rounded-full bg-white shadow-sm transition-transform", checked ? "translate-x-[22px]" : "translate-x-0.5")} />
      </button>
    </div>
  );
}
