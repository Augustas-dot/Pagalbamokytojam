import type { Metadata } from "next";
import Link from "next/link";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Slaptažodžio atkūrimas" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Slaptažodžio atkūrimas</h1>
      <p className="mt-1.5 text-[15px] text-muted">Įveskite el. pašto adresą – atsiųsime saugią nuorodą naujam slaptažodžiui nustatyti.</p>
      <div className="mt-7">
        <ForgotForm />
      </div>
      <p className="mt-8 border-t border-border pt-6 text-center text-sm">
        <Link href="/login" className="font-medium text-accent hover:text-accent-hover">
          Grįžti į prisijungimą
        </Link>
      </p>
    </>
  );
}
