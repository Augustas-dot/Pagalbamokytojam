import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { RegisterForm } from "./register-form";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Registracija" };

export default async function RegisterPage() {
  // Grąžina tik: ar registracija atvira ir leidžiamą domeną (jokių vidinių duomenų).
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("registration_settings");
  const settings = data?.[0];

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Registracija į sistemą</h1>
      <p className="mt-1.5 text-[15px] text-muted">
        Pateikite prašymą prisijungti. Paskyrą patvirtins administratorius.
      </p>
      <div className="mt-7">
        {!settings ? (
          <Alert tone="danger" title="Nepavyko pasiekti serverio">
            {error ? "Bandykite dar kartą po kelių minučių." : "Registracijos nustatymai nerasti."}
          </Alert>
        ) : settings.registration_open ? (
          <RegisterForm domain={settings.allowed_email_domain} />
        ) : (
          <Alert tone="warning" title="Registracija uždaryta">
            Šiuo metu naujų narių registracija nevykdoma. Kreipkitės į Mokinių tarybos administratorių.
          </Alert>
        )}
      </div>
      <p className="mt-8 border-t border-border pt-6 text-center text-sm text-muted">
        Jau turite paskyrą?{" "}
        <Link href="/login" className="font-medium text-accent hover:text-accent-hover">
          Prisijungti
        </Link>
      </p>
    </>
  );
}
