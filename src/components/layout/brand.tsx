import { cn } from "@/lib/cn";

/** Platformos logotipas ir pavadinimas (keičiami nustatymuose). */
export function Brand({ name, logoUrl, className, size = "md", subtitle }: { name: string; logoUrl?: string | null; className?: string; size?: "md" | "lg"; subtitle?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt="" className={cn("rounded-lg object-contain", size === "lg" ? "size-11" : "size-8")} />
      ) : (
        <BrandMark className={size === "lg" ? "size-11" : "size-8"} />
      )}
      <span className="flex flex-col leading-none">
        <span className={cn("font-display font-extrabold tracking-[0.02em] text-ink", size === "lg" ? "text-xl" : "text-[1.02rem]")}>{name}</span>
        {subtitle ? <span className="mt-1 text-[0.7rem] font-medium tracking-wide text-subtle uppercase">{subtitle}</span> : null}
      </span>
    </span>
  );
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("shrink-0", className)} aria-hidden>
      <rect width="64" height="64" rx="16" fill="var(--accent)" />
      <path d="M20 44V20h13.5a10 10 0 0 1 0 20H27" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
