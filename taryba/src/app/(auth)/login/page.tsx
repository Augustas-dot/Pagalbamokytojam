import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./login-form";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Prisijungimas" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; reason?: string }> }) {
  const { next, reason } = await searchParams;
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Prisijungimas</h1>
      <p className="mt-1.5 text-[15px] text-muted">Prisijunkite prie Mokinių tarybos vidinės sistemos.</p>
      <div className="mt-7 space-y-5">
        {reason === "link-expired" ? <Alert tone="warning">Nuoroda nebegalioja arba jau panaudota. Pabandykite dar kartą.</Alert> : null}
        {reason === "signed-out" ? <Alert tone="success">Sėkmingai atsijungėte.</Alert> : null}
        <LoginForm next={next} />
      </div>
      <p className="mt-8 border-t border-border pt-6 text-center text-sm text-muted">
        Dar neturite paskyros?{" "}
        <Link href="/register" className="font-medium text-accent hover:text-accent-hover">
          Registruotis į sistemą
        </Link>
      </p>
    </>
  );
}
