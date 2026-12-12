import Link from "next/link";
import { Brand } from "@/components/layout/brand";
import { getSettings } from "@/lib/settings";

export default async function LegalLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <div className="min-h-dvh">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" className="rounded-lg">
            <Brand name={settings.platform_name} logoUrl={settings.logo_url} />
          </Link>
          <nav aria-label="Teisinė informacija" className="flex gap-4 text-sm font-medium">
            <Link href="/privacy" className="text-muted hover:text-ink">
              Privatumas
            </Link>
            <Link href="/terms" className="text-muted hover:text-ink">
              Taisyklės
            </Link>
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        {children}
      </main>
    </div>
  );
}
