import { Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button";

const control = "h-9 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm text-ink outline-none focus:border-accent focus:ring-3 focus:ring-accent/15";

/** Filtrų juosta (GET forma – veikia ir be JavaScript). */
export function PeriodFilter({
  action,
  from,
  to,
  committee,
  committees,
  member,
  members,
  resetHref,
}: {
  action: string;
  from: string;
  to: string;
  committee?: string;
  committees?: { id: number; name: string }[];
  member?: string;
  members?: { id: string; label: string }[];
  resetHref: string;
}) {
  return (
    <form action={action} method="get" className="mb-5 flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-xs sm:flex-row sm:flex-wrap sm:items-end">
      {committees ? (
        <label className="block min-w-44 flex-1 space-y-1 text-[13px] font-medium text-ink-2">
          Komitetas
          <select name="committee" defaultValue={committee ?? ""} className={control}>
            <option value="">Visi komitetai</option>
            {committees.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {members ? (
        <label className="block min-w-52 flex-1 space-y-1 text-[13px] font-medium text-ink-2">
          Narys
          <select name="member" defaultValue={member ?? ""} className={control}>
            <option value="">Visi nariai</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <label className="block space-y-1 text-[13px] font-medium text-ink-2">
        Nuo
        <input type="date" name="from" defaultValue={from} className={control} />
      </label>
      <label className="block space-y-1 text-[13px] font-medium text-ink-2">
        Iki
        <input type="date" name="to" defaultValue={to} className={control} />
      </label>
      <div className="flex gap-2">
        <Button type="submit" size="sm" className="h-9">
          <Filter className="size-4" aria-hidden />
          Rodyti
        </Button>
        <ButtonLink href={resetHref} variant="ghost" size="sm" className="h-9">
          Išvalyti
        </ButtonLink>
      </div>
    </form>
  );
}
