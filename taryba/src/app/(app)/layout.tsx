import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCommittees } from "@/lib/data";
import { Sidebar } from "@/components/layout/sidebar";
import { navFor } from "@/components/layout/nav";
import { ROLE_LABEL, isAdmin } from "@/lib/roles";
import { fullName, initials } from "@/lib/format";

/** Visa vidinė sistema: tik prisijungę ir patvirtinti nariai. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireMember();
  const committees = await getCommittees();
  const committee = committees.find((c) => c.id === profile.committee_id) ?? null;

  let pendingCount = 0;
  if (isAdmin(profile)) {
    const supabase = await createClient();
    const { count } = await supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "pending");
    pendingCount = count ?? 0;
  }

  return (
    <div className="min-h-dvh">
      <Sidebar
        items={navFor(profile)}
        isAdmin={isAdmin(profile)}
        pendingCount={pendingCount}
        user={{ name: fullName(profile), initials: initials(profile), role: ROLE_LABEL[profile.role], committee: committee?.name ?? null }}
      />
      <main className="lg:pl-[264px]">
        <div className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6 lg:px-10 lg:py-9">{children}</div>
      </main>
    </div>
  );
}
