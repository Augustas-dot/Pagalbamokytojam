import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Naujas slaptažodis" };

export default async function ResetPasswordPage() {
  // Atkūrimo nuoroda sukuria laikiną sesiją; be jos – atgal į prisijungimą.
  const user = await getCurrentUser();
  if (!user) redirect("/login?reason=link-expired");
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Naujas slaptažodis</h1>
      <p className="mt-1.5 text-[15px] text-muted">Sukurkite naują slaptažodį paskyrai {user.email}.</p>
      <div className="mt-7">
        <ResetForm />
      </div>
    </>
  );
}
