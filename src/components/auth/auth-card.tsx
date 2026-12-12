import type { ReactNode } from "react";

export function AuthHeading({ title, description }: { title: string; description?: ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="font-display text-[1.75rem] leading-tight font-bold tracking-[-0.03em] text-ink">{title}</h1>
      {description ? <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">{description}</p> : null}
    </div>
  );
}
