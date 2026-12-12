import type { Metadata } from "next";
import Link from "next/link";
import { Megaphone, Pencil, Plus, Trash2 } from "lucide-react";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { committeeMap, getCommittees, profileNames } from "@/lib/data";
import { can } from "@/lib/roles";
import { fullName } from "@/lib/format";
import { withParams } from "@/lib/url";
import { cn } from "@/lib/cn";
import { deleteAnnouncement } from "@/server/announcements";
import { PageHeader } from "@/components/ui/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { AnnouncementCard } from "@/components/announcements/announcement-card";

export const metadata: Metadata = { title: "Pranešimai" };

const PAGE_SIZE = 15;
type SP = { filter?: string; page?: string; created?: string; updated?: string; deleted?: string };

export default async function AnnouncementsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const profile = await requireMember();
  const supabase = await createClient();
  const [committees, list] = await Promise.all([committeeMap(), getCommittees()]);
  const filter = sp.filter === "council" || sp.filter === "important" || (sp.filter && committees.has(Number(sp.filter))) ? sp.filter : undefined;
  const page = Math.max(1, Math.min(500, Number(sp.page) || 1));

  let q = supabase.from("announcements").select("*", { count: "exact" });
  if (filter === "council") q = q.is("committee_id", null);
  else if (filter === "important") q = q.in("priority", ["important", "critical"]);
  else if (filter) q = q.eq("committee_id", Number(filter));
  const { data, count } = await q.order("published_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const items = data ?? [];
  const authors = await profileNames(items.map((a) => a.author_id));
  const total = count ?? 0;

  const filters = [
    { value: undefined, label: "Visi" },
    { value: "important", label: "Svarbūs" },
    { value: "council", label: "Visai tarybai" },
    ...list.map((c) => ({ value: String(c.id), label: c.name })),
  ];

  return (
    <>
      <PageHeader
        title="Pranešimai"
        description="Vidiniai tarybos ir komitetų pranešimai."
        actions={
          can.postAnnouncements(profile) ? (
            <ButtonLink href="/announcements/new">
              <Plus className="size-4" aria-hidden />
              Naujas pranešimas
            </ButtonLink>
          ) : null
        }
      />
      {sp.created ? <Alert tone="success" className="mb-4">Pranešimas paskelbtas.</Alert> : null}
      {sp.updated ? <Alert tone="success" className="mb-4">Pranešimas atnaujintas.</Alert> : null}
      {sp.deleted ? <Alert tone="success" className="mb-4">Pranešimas ištrintas.</Alert> : null}

      <nav aria-label="Filtras" className="-mx-1 mb-5 flex gap-1 overflow-x-auto px-1 pb-1">
        {filters.map((f) => (
          <Link
            key={f.label}
            href={withParams("/announcements", {}, { filter: f.value })}
            aria-current={filter === f.value ? "page" : undefined}
            className={cn(
              "inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-[13px] font-medium transition-colors",
              filter === f.value ? "border-ink bg-ink text-white" : "border-border bg-surface text-ink-2 hover:border-border-strong",
            )}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      {items.length ? (
        <div className="max-w-3xl space-y-4">
          {items.map((a) => (
            <AnnouncementCard
              key={a.id}
              a={a}
              author={fullName(authors.get(a.author_id ?? ""))}
              committees={committees}
              actions={
                can.manageAnnouncement(profile, a) ? (
                  <>
                    <ButtonLink href={`/announcements/${a.id}/edit`} variant="ghost" size="sm">
                      <Pencil className="size-3.5" aria-hidden />
                      Redaguoti
                    </ButtonLink>
                    <ConfirmAction action={deleteAnnouncement.bind(null, a.id)} title="Ištrinti pranešimą?" description={`„${a.title}“ bus ištrintas visiems.`} confirmLabel="Ištrinti" variant="ghost">
                      <Trash2 className="size-3.5" aria-hidden />
                      Ištrinti
                    </ConfirmAction>
                  </>
                ) : null
              }
            />
          ))}
          {total > PAGE_SIZE ? (
            <div className="flex items-center justify-between pt-2 text-sm text-muted">
              <span>
                Puslapis {page} iš {Math.ceil(total / PAGE_SIZE)}
              </span>
              <div className="flex gap-2">
                {page > 1 ? <ButtonLink size="sm" variant="secondary" href={withParams("/announcements", { filter }, { page: page > 2 ? String(page - 1) : undefined })}>Naujesni</ButtonLink> : null}
                {page * PAGE_SIZE < total ? <ButtonLink size="sm" variant="secondary" href={withParams("/announcements", { filter }, { page: String(page + 1) })}>Senesni</ButtonLink> : null}
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <Card className="max-w-3xl">
          <EmptyState icon={Megaphone} title="Pranešimų nėra" description={can.postAnnouncements(profile) ? "Paskelbkite pirmąjį pranešimą." : "Kai bus paskelbta naujų pranešimų, jie atsiras čia."} />
        </Card>
      )}
    </>
  );
}
