import type { Metadata } from "next";
import Link from "next/link";
import { AuthHeading } from "@/components/auth/auth-card";
import { Alert } from "@/components/ui/alert";
import { getSettings } from "@/lib/settings";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Prisijungimas" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; reason?: string }> }) {
  const [{ next, reason }, settings] = await Promise.all([searchParams, getSettings()]);
  return (
    <>
      <AuthHeading title="Sveiki sugrįžę" description={`Prisijunkite prie ${settings.platform_name} ir pateikite užklausą arba stebėkite jos eigą.`} />
      {reason === "link-expired" ? (
        <Alert tone="warning" className="mb-5">
          Nuoroda nebegalioja arba jau panaudota. Pabandykite dar kartą.
        </Alert>
      ) : null}
      <LoginForm next={next} />
      <div className="mt-8 rounded-xl border border-border bg-surface px-4 py-3.5 text-sm text-muted">
        {settings.allow_registration ? (
          <>
            Neturite paskyros?{" "}
            <Link href="/register" className="font-semibold text-accent hover:text-accent-hover">
              Susikurkite paskyrą
            </Link>
          </>
        ) : (
          <>Neturite paskyros? Paprašykite administratoriaus pakvietimo – gausite nuorodą paskyrai susikurti.</>
        )}
      </div>
    </>
  );
}
