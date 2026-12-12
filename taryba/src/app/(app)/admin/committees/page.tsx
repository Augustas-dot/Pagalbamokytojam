import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCommittees } from "@/lib/data";
import { fullName } from "@/lib/format";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { CommitteeForm } from "@/components/admin/committee-form";

export const metadata: Metadata = { title: "Komitetų valdymas" };

export default async function AdminCommitteesPage() {
  const supabase = await createClient();
  const [committees, { data: people }] = await Promise.all([
    getCommittees(),
    supabase.from("profiles").select("id, first_name, last_name, role, committee_id").eq("status", "active"),
  ]);
  return (
    <div className="grid gap-5 xl:grid-cols-3">
      {committees.map((c) => {
        const members = (people ?? []).filter((p) => p.committee_id === c.id);
        const coordinators = members.filter((p) => p.role === "committee_coordinator");
        return (
          <Card key={c.id} className="flex flex-col">
            <CardHeader
              title={<span className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ backgroundColor: c.color }} aria-hidden />{c.name}</span>}
              description={`${members.length} aktyvūs nariai · koordinatorius: ${coordinators.length ? coordinators.map(fullName).join(", ") : "nepaskirtas"}`}
              action={
                <Link href={`/committees/${c.slug}`} className="text-muted hover:text-ink" aria-label="Atidaryti komiteto puslapį">
                  <ExternalLink className="size-4" aria-hidden />
                </Link>
              }
            />
            <CardBody className="flex-1 p-5">
              <CommitteeForm id={c.id} name={c.name} description={c.description} />
            </CardBody>
            <p className="border-t border-border px-5 py-3 text-xs text-muted">
              Koordinatorių ir narius priskirkite skiltyje <Link href={`/admin/members?committee=${c.id}`} className="font-medium text-accent hover:underline">Visi nariai</Link>.
            </p>
          </Card>
        );
      })}
    </div>
  );
}
