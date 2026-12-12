import type { Metadata } from "next";
import { AuthHeading } from "@/components/auth/auth-card";
import { ButtonLink } from "@/components/ui/button";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/settings";
import { hashToken } from "@/lib/tokens";
import { InviteForm } from "./invite-form";

export const metadata: Metadata = { title: "Pakvietimas" };

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const settings = await getSettings();
  const valid = /^[A-Za-z0-9_-]{20,200}$/.test(token);
  const { data: invitation } = valid
    ? await createAdminClient().from("invitations").select("email, full_name, expires_at, accepted_at, revoked_at").eq("token_hash", hashToken(token)).maybeSingle()
    : { data: null };

  const usable = invitation && !invitation.accepted_at && !invitation.revoked_at && new Date(invitation.expires_at) > new Date();

  if (!usable) {
    return (
      <>
        <AuthHeading
          title={invitation?.accepted_at ? "Pakvietimas jau panaudotas" : "Pakvietimas negalioja"}
          description={invitation?.accepted_at ? "Paskyra jau sukurta – prisijunkite su savo el. paštu ir slaptažodžiu." : "Nuoroda pasibaigusi arba atšaukta. Paprašykite administratoriaus naujo pakvietimo."}
        />
        <ButtonLink href="/login" variant="secondary" className="w-full">
          Eiti į prisijungimą
        </ButtonLink>
      </>
    );
  }

  return (
    <>
      <AuthHeading title="Jūs pakviesti!" description={`Susikurkite slaptažodį ir pradėkite naudotis ${settings.platform_name}.`} />
      <InviteForm token={token} email={invitation.email} fullName={invitation.full_name} />
    </>
  );
}
