import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/auth-schemas";

/**
 * El. laiškų nuorodos su token_hash (naudojama, jei Supabase el. laiškų
 * šablonuose nurodyta: {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery).
 * Veikia net jei nuoroda atidaroma kitoje naršyklėje.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const next = safeNextPath(url.searchParams.get("next")) ?? (type === "recovery" ? "/reset-password" : "/");

  if (tokenHash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  return NextResponse.redirect(new URL("/login?reason=link-expired", url.origin));
}
