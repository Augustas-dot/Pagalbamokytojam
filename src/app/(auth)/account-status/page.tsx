import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Clock, ShieldOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCurrentUser, homePathFor } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { signOut } from "@/app/auth/actions";

export const metadata: Metadata = { title: "Paskyros būsena" };

export default async function AccountStatusPage() {
  const [user, settings] = await Promise.all([getCurrentUser(), getSettings()]);
  if (!user) redirect("/login");
  if (user.profile.account_status === "active") redirect(homePathFor(user.profile));

  const pending = user.profile.account_status === "pending";
  const Icon = pending ? Clock : ShieldOff;
  return (
    <div className="rounded-2xl border border-border bg-surface p-7 text-center shadow-sm">
      <div className={`mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl ${pending ? "bg-warning-soft text-warning" : "bg-danger-soft text-danger"}`}>
        <Icon className="size-7" aria-hidden />
      </div>
      <h1 className="font-display text-xl font-bold tracking-[-0.02em]">{pending ? "Paskyra laukia patvirtinimo" : "Prieiga apribota"}</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        {pending
          ? "Jūsų paskyra sukurta. Administratorius ją peržiūrės ir patvirtins – tada galėsite pateikti užklausas."
          : "Administratorius apribojo šios paskyros prieigą. Jei manote, kad tai klaida, susisiekite su administratoriumi."}
        {settings.support_email ? (
          <>
            {" "}
            <a className="font-medium text-accent" href={`mailto:${settings.support_email}`}>
              {settings.support_email}
            </a>
          </>
        ) : null}
      </p>
      <form action={signOut} className="mt-6">
        <Button type="submit" variant="secondary" className="w-full">
          Atsijungti
        </Button>
      </form>
    </div>
  );
}
