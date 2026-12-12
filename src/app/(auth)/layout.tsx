import Link from "next/link";
import { CheckCircle2, MessagesSquare, Upload } from "lucide-react";
import { Brand } from "@/components/layout/brand";
import { getSettings } from "@/lib/settings";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  const features = [
    { icon: Upload, title: "Pateikite užklausą per kelias minutes", text: "Pasirinkite pagalbos tipą, įkelkite failus ar nuorodas." },
    { icon: MessagesSquare, title: "Bendraukite vienoje vietoje", text: "Visi klausimai ir atsakymai – prie konkrečios užklausos." },
    { icon: CheckCircle2, title: "Gaukite rezultatą", text: "Atsisiųskite atliktą darbą ir stebėkite jo eigą." },
  ];

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="relative hidden overflow-hidden border-r border-border bg-surface lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div aria-hidden className="pointer-events-none absolute -top-40 -left-40 size-[520px] rounded-full bg-accent-soft blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute right-[-120px] bottom-[-160px] size-[420px] rounded-full bg-[#f1efe8] blur-3xl" />
        <div className="relative">
          <Brand name={settings.platform_name} logoUrl={settings.logo_url} size="lg" />
        </div>
        <div className="relative max-w-md">
          <h2 className="font-display text-[2.1rem] leading-[1.15] font-bold tracking-[-0.03em] text-ink">{settings.tagline}</h2>
          <ul className="mt-10 space-y-6">
            {features.map((f) => (
              <li key={f.title} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface shadow-xs">
                  <f.icon className="size-[18px] text-accent" aria-hidden />
                </span>
                <span>
                  <span className="block font-semibold text-ink">{f.title}</span>
                  <span className="mt-0.5 block text-sm text-muted">{f.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-subtle">
          © {new Date().getFullYear()} {settings.organization_name ?? settings.platform_name}
        </p>
      </aside>

      <div className="flex min-h-dvh flex-col px-5 pt-[max(env(safe-area-inset-top),1.5rem)] pb-6 sm:px-8">
        <div className="lg:hidden">
          <Brand name={settings.platform_name} logoUrl={settings.logo_url} />
        </div>
        <main id="main" className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[400px] animate-fade-in-up">{children}</div>
        </main>
        <footer className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted">
          <Link href="/privacy" className="hover:text-ink">
            Privatumo politika
          </Link>
          <Link href="/terms" className="hover:text-ink">
            Naudojimosi taisyklės
          </Link>
          {settings.support_email ? (
            <a href={`mailto:${settings.support_email}`} className="hover:text-ink">
              {settings.support_email}
            </a>
          ) : null}
        </footer>
      </div>
    </div>
  );
}
