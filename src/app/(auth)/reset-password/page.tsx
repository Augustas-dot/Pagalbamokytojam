import type { Metadata } from "next";
import { AuthHeading } from "@/components/auth/auth-card";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Naujas slaptažodis" };

export default async function ResetPasswordPage() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <>
        <AuthHeading title="Nuoroda nebegalioja" description="Slaptažodžio atkūrimo nuoroda pasibaigė arba jau buvo panaudota. Paprašykite naujos." />
        <ButtonLink href="/forgot-password" className="w-full">
          Gauti naują nuorodą
        </ButtonLink>
      </>
    );
  }
  return (
    <>
      <AuthHeading title="Susikurkite naują slaptažodį" description={`Paskyra: ${user.profile.email}`} />
      <ResetForm />
    </>
  );
}
