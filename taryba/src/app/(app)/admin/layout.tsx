import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AdminTabs } from "@/components/admin/admin-tabs";

/** Administratoriaus skydas – prieinamas tik ADMIN vaidmeniui (taip pat užtikrina RLS). */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const supabase = await createClient();
  const { count } = await supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "pending");
  return (
    <>
      <div className="mb-4">
        <p className="text-xs font-semibold tracking-wider text-muted uppercase">Administratoriaus skydas</p>
      </div>
      <AdminTabs pending={count ?? 0} />
      {children}
    </>
  );
}
