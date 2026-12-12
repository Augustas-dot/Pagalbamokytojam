import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export const controlClasses =
  "w-full rounded-xl border border-border bg-surface px-3.5 text-[0.95rem] text-ink shadow-xs transition-[border-color,box-shadow] placeholder:text-subtle hover:border-border-strong focus:border-accent focus:outline-none focus:ring-4 focus:ring-[var(--accent-ring)] disabled:bg-surface-3 disabled:text-muted aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-[rgb(180_35_53/0.18)]";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...props }, ref) {
  return <input ref={ref} className={cn(controlClasses, "h-11", className)} {...props} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, rows = 4, ...props }, ref) {
  return <textarea ref={ref} rows={rows} className={cn(controlClasses, "min-h-24 py-2.5 leading-relaxed", className)} {...props} />;
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, children, ...props }, ref) {
  return (
    <div className="relative">
      <select ref={ref} className={cn(controlClasses, "h-11 appearance-none pr-10", className)} {...props}>
        {children}
      </select>
      <svg aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
      </svg>
    </div>
  );
});

/**
 * Formos laukas su etikete, paaiškinimu ir klaidos pranešimu.
 * `id` turi sutapti su valdiklio id, kad veiktų ekrano skaitytuvai.
 */
export function Field({
  id,
  label,
  hint,
  error,
  required,
  optional,
  children,
  className,
}: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string | string[];
  required?: boolean;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const message = Array.isArray(error) ? error[0] : error;
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="flex items-baseline gap-1.5 text-sm font-medium text-ink">
        <span>{label}</span>
        {required ? (
          <span className="text-danger" aria-hidden>
            *
          </span>
        ) : null}
        {optional ? <span className="text-xs font-normal text-subtle">(neprivaloma)</span> : null}
      </label>
      {children}
      {hint && !message ? (
        <p id={`${id}-hint`} className="text-[0.8rem] leading-snug text-muted">
          {hint}
        </p>
      ) : null}
      {message ? (
        <p id={`${id}-error`} role="alert" className="flex items-start gap-1.5 text-[0.8rem] font-medium text-danger">
          <svg aria-hidden viewBox="0 0 20 20" fill="currentColor" className="mt-0.5 size-3.5 shrink-0">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
          </svg>
          {message}
        </p>
      ) : null}
    </div>
  );
}

/** ARIA atributai valdikliui pagal klaidą/paaiškinimą. */
export function describedBy(id: string, error?: string | string[], hint?: boolean) {
  const has = Array.isArray(error) ? error.length > 0 : Boolean(error);
  return {
    "aria-invalid": has || undefined,
    "aria-describedby": has ? `${id}-error` : hint ? `${id}-hint` : undefined,
  } as const;
}
