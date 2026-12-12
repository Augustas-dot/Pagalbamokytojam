import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarClock, CheckCircle2, Clock3, Inbox, MessageCircle, MessageCircleQuestion, Sparkles, Timer, UserRoundCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { CategoryIcon } from "@/components/requests/category-icon";
import { requireAdminPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { addDays, describeDue, formatPlainDate, formatRelative, todayInVilnius } from "@/lib/format";
import { IN_PROGRESS_STATUSES, OPEN_STATUSES } from "@/lib/status";

export const metadata: Metadata = { title: "Administravimo skydas" };

export default async function AdminDashboard() {
  const profile = await requireAdminPage();
  const supabase = await createClient();
  const today = todayInVilnius();
  // Šiandienos pradžia Lietuvos laiku (UTC laiko žyma).
  const startOfToday = new Date(new Date(`${today}T00:00:00Z`).getTime() - vilniusOffsetMs(today)).toISOString();

  const [{ data: requests }, { data: teacherMessages }, { data: pendingAccounts }] = await Promise.all([
    supabase.from("requests").select("id, request_number, title, category, status, priority, due_date, created_at, completed_at, user_id, profiles!requests_user_id_fkey(full_name)").order("created_at", { ascending: false }),
    supabase.from("messages").select("id, request_id, message, created_at, sender_id, read_at, requests!inner(user_id, title, request_number)").order("created_at", { ascending: false }).limit(30),
    supabase.from("profiles").select("id", { count: "exact" }).eq("account_status", "pending"),
  ]);

  const all = requests ?? [];
  const count = (pred: (r: (typeof all)[number]) => boolean) => all.filter(pred).length;
  const open = all.filter((r) => OPEN_STATUSES.includes(r.status));
  const upcoming = open
    .filter((r) => r.due_date && r.due_date >= today && r.due_date <= addDays(today, 7))
    .sort((a, b) => (a.due_date ?? "").localeCompare(b.due_date ?? ""))
    .slice(0, 6);
  const overdue = open.filter((r) => r.due_date && r.due_date < today).sort((a, b) => (a.due_date ?? "").localeCompare(b.due_date ?? ""));
  const latestMessages = (teacherMessages ?? []).filter((m) => m.sender_id === m.requests.user_id).slice(0, 5);
  const recentDone = all
    .filter((r) => r.status === "completed" && r.completed_at)
    .sort((a, b) => (b.completed_at ?? "").localeCompare(a.completed_at ?? ""))
    .slice(0, 5);
  const newest = all.filter((r) => r.status === "new").slice(0, 5);

  return (
    <>
      <PageHeader title="Administravimo skydas" description={`Sveiki, ${profile.full_name.split(" ")[0]}. Štai kas vyksta šiandien.`} />

      {pendingAccounts?.length ? (
        <Link href="/admin/teachers?status=pending" className="mb-6 flex items-center gap-3 rounded-2xl border border-[#f4dfb8] bg-warning-soft px-4 py-3 text-sm font-medium text-[#7a4805]">
          <UserRoundCheck className="size-5 shrink-0" aria-hidden />
          <span className="flex-1">Naujų paskyrų, laukiančių patvirtinimo: {pendingAccounts.length}</span>
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      ) : null}

      <section aria-label="Statistika" className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Visos užklausos" value={all.length} icon={<Inbox />} href="/admin/requests?status=all" />
        <StatCard label="Naujos" value={count((r) => r.status === "new")} icon={<Sparkles />} tone="info" href="/admin/requests?status=new" />
        <StatCard label="Reikia patikslinimo" value={count((r) => r.status === "needs_info")} icon={<MessageCircleQuestion />} tone="warning" href="/admin/requests?status=needs_info" />
        <StatCard label="Vykdomos" value={count((r) => IN_PROGRESS_STATUSES.includes(r.status))} icon={<Clock3 />} tone="accent" href="/admin/requests?status=active" />
        <StatCard label="Laukia mokytojo" value={count((r) => r.status === "awaiting_teacher")} icon={<Timer />} tone="violet" href="/admin/requests?status=awaiting_teacher" />
        <StatCard label="Atliktos" value={count((r) => r.status === "completed")} icon={<CheckCircle2 />} tone="success" href="/admin/requests?status=completed" />
      </section>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
        <StatCard label="Šiandien gautos" value={count((r) => r.created_at >= startOfToday)} icon={<Inbox />} />
        <StatCard label="Terminai per 7 d." value={upcoming.length} icon={<CalendarClock />} tone="info" href="/admin/calendar" />
        <StatCard label="Vėluojančios" value={overdue.length} icon={<AlertTriangle />} tone={overdue.length ? "danger" : "neutral"} href="/admin/requests?due=overdue" />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Naujos užklausos" action={<SeeAll href="/admin/requests?status=new" />} />
          <CardBody className="pt-3">
            <RequestMiniList items={newest} empty="Naujų užklausų nėra." />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Artėjantys terminai" description="Per artimiausias 7 dienas" action={<SeeAll href="/admin/calendar" />} />
          <CardBody className="pt-3">
            <RequestMiniList items={upcoming} empty="Artimiausiu metu terminų nėra." showDue />
          </CardBody>
        </Card>

        {overdue.length ? (
          <Card className="border-[#f5cbd1]">
            <CardHeader title="Vėluojančios užklausos" icon={<AlertTriangle className="size-5 text-danger" />} action={<SeeAll href="/admin/requests?due=overdue" />} />
            <CardBody className="pt-3">
              <RequestMiniList items={overdue.slice(0, 6)} empty="" showDue />
            </CardBody>
          </Card>
        ) : null}

        <Card>
          <CardHeader title="Naujausios mokytojų žinutės" icon={<MessageCircle className="size-5" />} />
          <CardBody className="pt-3">
            {latestMessages.length ? (
              <ul className="divide-y divide-border">
                {latestMessages.map((m) => (
                  <li key={m.id}>
                    <Link href={`/admin/requests/${m.request_id}#messages`} className="-mx-2 flex items-start gap-3 rounded-lg px-2 py-3 hover:bg-surface-2">
                      {!m.read_at ? <span className="mt-2 size-2 shrink-0 rounded-full bg-accent" aria-label="Neperskaityta" /> : <span className="mt-2 size-2 shrink-0" />}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink">{m.requests.title}</span>
                        <span className="block truncate text-sm text-muted">{m.message}</span>
                      </span>
                      <span className="shrink-0 text-xs text-subtle">{formatRelative(m.created_at)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-4 text-sm text-muted">Naujų žinučių nėra.</p>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Paskutiniai atlikti darbai" icon={<CheckCircle2 className="size-5 text-success" />} />
          <CardBody className="pt-3">
            <RequestMiniList items={recentDone} empty="Atliktų darbų dar nėra." />
          </CardBody>
        </Card>
      </div>
    </>
  );
}

function vilniusOffsetMs(date: string) {
  const d = new Date(`${date}T12:00:00Z`);
  const local = new Date(d.toLocaleString("en-US", { timeZone: "Europe/Vilnius" }));
  const utc = new Date(d.toLocaleString("en-US", { timeZone: "UTC" }));
  return local.getTime() - utc.getTime();
}

function SeeAll({ href }: { href: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:text-accent-hover">
      Visos <ArrowRight className="size-4" aria-hidden />
    </Link>
  );
}

type Mini = {
  id: string;
  request_number: string;
  title: string;
  category: "music" | "event" | "computer" | "software" | "documents" | "other";
  status: Parameters<typeof StatusBadge>[0]["status"];
  due_date: string | null;
  profiles: { full_name: string } | null;
};

function RequestMiniList({ items, empty, showDue }: { items: Mini[]; empty: string; showDue?: boolean }) {
  if (!items.length) return <p className="py-4 text-sm text-muted">{empty}</p>;
  return (
    <ul className="divide-y divide-border">
      {items.map((r) => {
        const due = showDue ? describeDue(r.due_date) : null;
        return (
          <li key={r.id}>
            <Link href={`/admin/requests/${r.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 hover:bg-surface-2">
              <CategoryIcon category={r.category} className="size-9" iconClassName="size-4" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink">{r.title}</span>
                <span className="block truncate text-xs text-muted">
                  {r.request_number} · {r.profiles?.full_name ?? "—"}
                  {showDue && r.due_date ? ` · ${formatPlainDate(r.due_date)}` : ""}
                </span>
              </span>
              {due ? (
                <Badge tone={due.tone} size="sm">
                  {due.text}
                </Badge>
              ) : (
                <StatusBadge status={r.status} audience="admin" size="sm" />
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
