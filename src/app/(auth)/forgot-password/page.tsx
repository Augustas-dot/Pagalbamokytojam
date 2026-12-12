import type { Metadata } from "next";
import Link from "next/link";
import { AuthHeading } from "@/components/auth/auth-card";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Slaptažodžio atkūrimas" };

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthHeading title="Pamiršote slaptažodį?" description="Įveskite paskyros el. pašto adresą – atsiųsime saugią nuorodą naujam slaptažodžiui susikurti." />
      <ForgotForm />
      <p className="mt-6 text-center text-sm text-muted">
        <Link href="/login" className="font-semibold text-accent hover:text-accent-hover">
          Grįžti į prisijungimą
        </Link>
      </p>
    </>
  );
}
