import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { committeeMap } from "@/lib/data";
import { ROLE_DESCRIPTION, ROLE_LABEL, ROLE_ORDER } from "@/lib/roles";
import { fullName } from "@/lib/format";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Vaidmenys" };

export default async function RolesPage() {
  const supabase = await createClient();
  const [committees, { data: people }] = await Promise.all([
    committeeMap(),
    supabase.from("profiles").select("id, first_name, last_name, role, committee_id").eq("status", "active").order("last_name"),
  ]);
  return (
    <div className="space-y-5">
      <p className="max-w-3xl text-sm text-muted">
        Vaidmenį keičia tik administratorius (nario puslapyje). Teisės užtikrinamos ne tik sąsajoje, bet ir duomenų bazėje (eilučių lygio saugumas), todėl jų negalima apeiti.
      </p>
      <div className="grid gap-5 lg:grid-cols-2">
        {ROLE_ORDER.map((r) => {
          const holders = (people ?? []).filter((p) => p.role === r);
          return (
            <Card key={r}>
              <CardHeader title={ROLE_LABEL[r]} action={<Badge tone="accent">{holders.length}</Badge>} />
              <CardBody className="space-y-4">
                <ul className="space-y-1.5 text-sm text-ink-2">
                  {ROLE_DESCRIPTION[r].map((d) => (
                    <li key={d} className="flex gap-2">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
                      {d}
                    </li>
                  ))}
                </ul>
                {r !== "member" ? (
                  <div className="border-t border-border pt-3">
                    {holders.length ? (
                      <ul className="flex flex-wrap gap-1.5">
                        {holders.map((p) => (
                          <li key={p.id}>
                            <Link href={`/admin/members/${p.id}`} className="inline-flex items-center gap-1 rounded-md bg-surface-3 px-2 py-1 text-xs font-medium text-ink-2 hover:bg-accent-soft hover:text-accent">
                              {fullName(p)}
                              {p.committee_id ? <span className="text-muted">· {committees.get(p.committee_id)?.name}</span> : null}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-muted">Niekam nepriskirta.</p>
                    )}
                  </div>
                ) : (
                  <p className="border-t border-border pt-3 text-xs text-muted">
                    <Link href="/admin/members?role=member" className="font-medium text-accent hover:underline">Peržiūrėti narius</Link>
                  </p>
                )}
              </CardBody>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
