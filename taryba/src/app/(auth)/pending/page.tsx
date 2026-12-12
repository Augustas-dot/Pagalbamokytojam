import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Clock, LogOut, ShieldX, UserX } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { signOut } from "@/server/auth";
import { Button } from "@/components/ui/button";
import { fullName } from "@/lib/format";

export const metadata: Metadata = { title: "Paskyros būsena" };

const content = {
  pending: {
    Icon: Clock,
    tone: "bg-warning-soft text-warning",
    title: "Laukiama patvirtinimo",
    text: "Jūsų prašymas gautas. Administratorius jį peržiūrės, priskirs komitetą ir vaidmenį. Patvirtinus galėsite prisijungti prie vidinės sistemos.",
  },
  rejected: {
    Icon: ShieldX,
    tone: "bg-danger-soft text-danger",
    title: "Registracija atmesta",
    text: "Administratorius atmetė prašymą prisijungti prie sistemos. Jei manote, kad tai klaida, kreipkitės į Mokinių tarybos administratorių.",
  },
  inactive: {
    Icon: UserX,
    tone: "bg-surface-3 text-ink-2",
    title: "Paskyra neaktyvi",
    text: "Jūsų prieiga prie Mokinių tarybos sistemos sustabdyta. Dėl jos atnaujinimo kreipkitės į administratorių.",
  },
} as const;

export default async function PendingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.status === "active") redirect("/dashboard");
  const c = content[user.status];

  return (
    <div className="text-center">
      <div className={`mx-auto mb-5 grid size-14 place-items-center rounded-2xl ${c.tone}`}>
        <c.Icon className="size-6" aria-hidden />
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">{c.title}</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted">{c.text}</p>
      <dl className="mt-7 divide-y divide-border rounded-xl border border-border bg-surface-2 text-left text-sm">
        <div className="flex justify-between gap-4 px-4 py-3">
          <dt className="text-muted">Vardas, pavardė</dt>
          <dd className="font-medium">{fullName(user)}</dd>
        </div>
        <div className="flex justify-between gap-4 px-4 py-3">
          <dt className="text-muted">El. paštas</dt>
          <dd className="truncate font-medium">{user.email}</dd>
        </div>
        <div className="flex justify-between gap-4 px-4 py-3">
          <dt className="text-muted">Klasė</dt>
          <dd className="font-medium">{user.class_name || "—"}</dd>
        </div>
      </dl>
      <form action={signOut} className="mt-6">
        <Button type="submit" variant="secondary" className="w-full">
          <LogOut className="size-4" aria-hidden />
          Atsijungti
        </Button>
      </form>
    </div>
  );
}
