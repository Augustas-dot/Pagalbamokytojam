import Link from "next/link";
import type { UseFormRegisterReturn } from "react-hook-form";

export function AcceptTerms({ registration, error }: { registration: UseFormRegisterReturn; error?: string }) {
  return (
    <div>
      <label className="flex items-start gap-3 text-sm text-ink-2">
        <input type="checkbox" className="mt-0.5 size-[18px] shrink-0 rounded border-border-strong accent-[var(--accent)]" aria-invalid={Boolean(error) || undefined} {...registration} />
        <span>
          Sutinku su{" "}
          <Link href="/terms" target="_blank" className="font-medium text-accent hover:underline">
            naudojimosi taisyklėmis
          </Link>{" "}
          ir{" "}
          <Link href="/privacy" target="_blank" className="font-medium text-accent hover:underline">
            privatumo politika
          </Link>
          .
        </span>
      </label>
      {error ? (
        <p role="alert" className="mt-1.5 text-[0.8rem] font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
