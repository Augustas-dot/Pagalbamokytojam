import { Search } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { ROLE_LABEL, ROLE_ORDER, STATUS_LABEL } from "@/lib/roles";
import type { AccountStatus } from "@/lib/types";

const control = "h-9 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm text-ink outline-none focus:border-accent focus:ring-3 focus:ring-accent/15";

/** Narių paieška ir filtrai (GET forma). */
export function MemberFilters({
  action,
  values,
  committees,
  statuses,
}: {
  action: string;
  values: { q?: string; committee?: string; role?: string; status?: string };
  committees?: { id: number; name: string }[];
  statuses?: AccountStatus[];
}) {
  return (
    <form action={action} method="get" className="mb-5 flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-xs md:flex-row md:flex-wrap md:items-end">
      <label className="block min-w-56 flex-[2] space-y-1 text-[13px] font-medium text-ink-2">
        Paieška
        <span className="relative block">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" aria-hidden />
          <input type="search" name="q" defaultValue={values.q} placeholder="Vardas, pavardė, klasė ar el. paštas" maxLength={80} className={`${control} pl-9`} />
        </span>
      </label>
      {committees ? (
        <label className="block min-w-40 flex-1 space-y-1 text-[13px] font-medium text-ink-2">
          Komitetas
          <select name="committee" defaultValue={values.committee ?? ""} className={control}>
            <option value="">Visi</option>
            <option value="none">Be komiteto</option>
            {committees.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <label className="block min-w-40 flex-1 space-y-1 text-[13px] font-medium text-ink-2">
        Vaidmuo
        <select name="role" defaultValue={values.role ?? ""} className={control}>
          <option value="">Visi</option>
          {ROLE_ORDER.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABEL[r]}
            </option>
          ))}
        </select>
      </label>
      {statuses ? (
        <label className="block min-w-36 flex-1 space-y-1 text-[13px] font-medium text-ink-2">
          Būsena
          <select name="status" defaultValue={values.status ?? ""} className={control}>
            <option value="">Visos</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <div className="flex gap-2">
        <Button type="submit" size="sm" className="h-9">
          Ieškoti
        </Button>
        <ButtonLink href={action} variant="ghost" size="sm" className="h-9">
          Išvalyti
        </ButtonLink>
      </div>
    </form>
  );
}
