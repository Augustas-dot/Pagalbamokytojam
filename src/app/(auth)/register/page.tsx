import type { Metadata } from "next";
import Link from "next/link";
import { AuthHeading } from "@/components/auth/auth-card";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button";
import { getSettings } from "@/lib/settings";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Registracija" };

export default async function RegisterPage() {
  const settings = await getSettings();
  if (!settings.allow_registration) {
    return (
      <>
        <AuthHeading title="Registracija išjungta" description="Paskyras kuria administratorius. Paprašykite pakvietimo – el. paštu arba kitu būdu gausite nuorodą paskyrai susikurti." />
        <ButtonLink href="/login" variant="secondary" className="w-full">
          Grįžti į prisijungimą
        </ButtonLink>
      </>
    );
  }
  return (
    <>
      <AuthHeading title="Susikurkite paskyrą" description="Užtruks mažiau nei minutę." />
      {settings.require_approval ? (
        <Alert tone="info" className="mb-5">
          Naujas paskyras patvirtina administratorius. Gausite prieigą, kai tik paskyra bus patvirtinta.
        </Alert>
      ) : null}
      <RegisterForm />
      <p className="mt-6 text-center text-sm text-muted">
        Jau turite paskyrą?{" "}
        <Link href="/login" className="font-semibold text-accent hover:text-accent-hover">
          Prisijunkite
        </Link>
      </p>
    </>
  );
}
