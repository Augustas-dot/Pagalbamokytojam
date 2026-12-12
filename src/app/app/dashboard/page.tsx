import type { Metadata } from "next";
import { ArrowRight, CheckCircle2, Clock3, Inbox, MessageCircleQuestion, Plus } from "lucide-react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { StatCard } from "@/components/ui/stat-card";
import { RequestCard } from "@/components/requests/request-card";
import { CategoryIcon } from "@/components/requests/category-icon";
import { requireTeacherPage } from "@/lib/auth";
import { getTeacherRequests } from "@/lib/queries";
import { CATEGORY_META, CATEGORY_ORDER } from "@/lib/requests/categories";
import { IN_PROGRESS_STATUSES, WAITING_TEACHER_STATUSES } from "@/lib/status";

export const metadata: Metadata = { title: "Pagrindinis" };

export default async function TeacherDashboard() {
  const profile = await requireTeacherPage();
  const requests = await getTeacherRequests(profile.id);
  const firstName = profile.full_name.split(/\s+/)[0];

  const stats = {
    total: requests.length,
    inProgress: requests.filter((r) => IN_PROGRESS_STATUSES.includes(r.status) || r.status === "new").length,
    waiting: requests.filter((r) => WAITING_TEACHER_STATUSES.includes(r.status)).length,
    done: requests.filter((r) => r.status === "completed").length,
  };
  const attention = requests.filter((r) => WAITING_TEACHER_STATUSES.includes(r.status) || r.status === "ready_for_review" || r.unread > 0);
  const recent = requests.slice(0, 5);

  return (
    <div className="space-y-8 sm:space-y-10">
      <section className="relative overflow-hidden rounded-3xl border border-border bg-surface px-5 py-7 shadow-sm sm:px-8 sm:py-9">
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-accent-soft blur-2xl" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-[1.75rem] leading-tight font-bold tracking-[-0.03em] text-ink sm:text-[2.1rem]">Sveiki, {firstName}!</h1>
            <p className="mt-2 text-base text-muted sm:text-lg">Kuo galime jums padėti šiandien?</p>
          </div>
          <ButtonLink href="/app/requests/new" size="lg" className="w-full md:w-auto">
            <Plus className="size-5" aria-hidden />
            Pateikti naują užklausą
          </ButtonLink>
        </div>
      </section>

      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="sr-only">
          Užklausų statistika
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatCard label="Pateikta užklausų" value={stats.total} icon={<Inbox />} href="/app/requests" />
          <StatCard label="Vykdomos" value={stats.inProgress} icon={<Clock3 />} tone="accent" href="/app/requests?filter=active" />
          <StatCard label="Laukia patikslinimo" value={stats.waiting} icon={<MessageCircleQuestion />} tone="warning" href="/app/requests?filter=waiting" />
          <StatCard label="Atliktos" value={stats.done} icon={<CheckCircle2 />} tone="success" href="/app/requests?filter=completed" />
        </div>
      </section>

      {attention.length ? (
        <section aria-labelledby="attention-heading">
          <div className="mb-3 flex items-center gap-2">
            <span className="size-2 rounded-full bg-[#d48a1a]" aria-hidden />
            <h2 id="attention-heading" className="font-display text-lg font-semibold tracking-[-0.01em]">
              Reikia jūsų dėmesio
            </h2>
          </div>
          <div className="space-y-3">
            {attention.slice(0, 3).map((r) => (
              <RequestCard key={r.id} request={r} href={`/app/requests/${r.id}`} />
            ))}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="recent-heading">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="recent-heading" className="font-display text-lg font-semibold tracking-[-0.01em]">
            Paskutinės užklausos
          </h2>
          {requests.length > 0 ? (
            <Link href="/app/requests" className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:text-accent-hover">
              Visos užklausos <ArrowRight className="size-4" aria-hidden />
            </Link>
          ) : null}
        </div>
        {recent.length ? (
          <div className="space-y-3">
            {recent.map((r) => (
              <RequestCard key={r.id} request={r} href={`/app/requests/${r.id}`} />
            ))}
          </div>
        ) : (
          <Card>
            <EmptyState
              icon={<Inbox />}
              title="Kol kas neturite pateiktų užklausų."
              description="Prireikus pagalbos, pateikite naują užklausą – visa kita galėsite stebėti čia."
              action={
                <ButtonLink href="/app/requests/new">
                  <Plus className="size-4" aria-hidden />
                  Pateikti užklausą
                </ButtonLink>
              }
            />
          </Card>
        )}
      </section>

      <section aria-labelledby="quick-heading">
        <h2 id="quick-heading" className="mb-3 font-display text-lg font-semibold tracking-[-0.01em]">
          Greitai pradėkite
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORY_ORDER.map((c) => (
            <Link
              key={c}
              href={`/app/requests/new?category=${c}`}
              className="group flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 shadow-xs transition-[border-color,box-shadow] hover:border-border-strong hover:shadow-md"
            >
              <CategoryIcon category={c} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink group-hover:text-accent">{CATEGORY_META[c].label}</span>
                <span className="mt-0.5 line-clamp-1 block text-xs text-muted">{CATEGORY_META[c].description}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
