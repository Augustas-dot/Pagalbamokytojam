"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { publicEnv } from "@/lib/env";
import { forgotSchema, inviteAcceptSchema, loginSchema, registerSchema, resetSchema, safeNextPath } from "@/lib/auth-schemas";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { hashToken } from "@/lib/tokens";
import { toActionError, queueEmailDispatch } from "@/lib/actions";
import { notifyAdmins } from "@/lib/notify";
import type { ActionResult } from "@/lib/types";

type FieldErrors = Record<string, string[] | undefined>;

function invalid(error: z.ZodError): ActionResult<never> {
  return { ok: false, error: "Patikrinkite pažymėtus laukus.", fieldErrors: z.flattenError(error).fieldErrors as FieldErrors };
}

async function homeFor(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("role, account_status").eq("id", userId).maybeSingle();
  if (!data) return "/login";
  if (data.account_status !== "active") return "/account-status";
  return data.role === "admin" ? "/admin/dashboard" : "/app/dashboard";
}

// ---------------------------------------------------------------------------
export async function signIn(input: unknown, next?: string): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  try {
    const ip = await clientIp();
    // IP+paskyra – įprastas ribojimas; vien paskyra – nuo paskirstyto
    // (daug IP adresų) slaptažodžių spėliojimo (audito SEC-04).
    const withinLimit = (await rateLimit(`login:${ip}:${parsed.data.email}`, 8, 600)) && (await rateLimit(`login-account:${parsed.data.email}`, 30, 3600));
    if (!withinLimit) {
      return { ok: false, error: "Per daug bandymų. Palaukite kelias minutes ir bandykite dar kartą." };
    }
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error || !data.user) {
      return { ok: false, error: "Neteisingas el. pašto adresas arba slaptažodis." };
    }
    const home = await homeFor(data.user.id);
    const nextPath = safeNextPath(next);
    const allowed = nextPath && ((home.startsWith("/admin") && nextPath.startsWith("/admin")) || (home.startsWith("/app") && nextPath.startsWith("/app")));
    return { ok: true, data: { redirectTo: allowed ? nextPath : home } };
  } catch (e) {
    return toActionError(e);
  }
}

// ---------------------------------------------------------------------------
export async function register(input: unknown): Promise<ActionResult<{ redirectTo: string; pending: boolean }>> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  try {
    const admin = createAdminClient();
    const { data: settings } = await admin.from("app_settings").select("allow_registration, require_approval").eq("id", 1).single();
    if (!settings?.allow_registration) {
      return { ok: false, error: "Laisva registracija išjungta. Paprašykite administratoriaus pakvietimo." };
    }
    const ip = await clientIp();
    if (!(await rateLimit(`register:${ip}`, 5, 3600))) {
      return { ok: false, error: "Per daug registracijos bandymų. Bandykite vėliau." };
    }

    const { email, password, full_name } = parsed.data;
    const pending = settings.require_approval;
    const { data: created, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name },
      app_metadata: { initial_status: pending ? "pending" : "active" },
    });
    if (error || !created.user) {
      if (error?.message?.toLowerCase().includes("already")) {
        return { ok: false, error: "Paskyra su šiuo el. pašto adresu jau egzistuoja. Prisijunkite arba atkurkite slaptažodį." };
      }
      if (error?.message?.toLowerCase().includes("password")) {
        return { ok: false, error: "Slaptažodis per silpnas. Naudokite bent 8 simbolius su raidėmis ir skaičiais." };
      }
      return { ok: false, error: "Nepavyko sukurti paskyros. Bandykite dar kartą." };
    }

    // Būseną nustatome aiškiai ir patikriname – jei nepavyksta, paskyra
    // pašalinama, kad nepatvirtintas naudotojas negautų prieigos.
    const status = pending ? "pending" : "active";
    const { data: profile, error: statusError } = await admin
      .from("profiles")
      .update({ account_status: status })
      .eq("id", created.user.id)
      .select("account_status")
      .single();
    if (statusError || profile?.account_status !== status) {
      await admin.auth.admin.deleteUser(created.user.id);
      return { ok: false, error: "Nepavyko sukurti paskyros. Bandykite dar kartą." };
    }

    if (pending) {
      await notifyAdmins("account_pending", "Nauja registracija laukia patvirtinimo", `${full_name} (${email})`);
      queueEmailDispatch();
    }

    const supabase = await createClient();
    await supabase.auth.signInWithPassword({ email, password });
    return { ok: true, data: { redirectTo: pending ? "/account-status" : "/app/dashboard", pending } };
  } catch (e) {
    return toActionError(e);
  }
}

// ---------------------------------------------------------------------------
export async function requestPasswordReset(input: unknown): Promise<ActionResult> {
  const parsed = forgotSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  try {
    const ip = await clientIp();
    const allowed = (await rateLimit(`reset:${ip}`, 5, 3600)) && (await rateLimit(`reset:${parsed.data.email}`, 3, 3600));
    if (allowed) {
      const supabase = await createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
        redirectTo: `${publicEnv.siteUrl}/auth/callback?next=/reset-password`,
      });
      if (error) console.error("password reset failed", error.message);
    }
    // Visada tas pats atsakymas – neatskleidžiame, ar paskyra egzistuoja.
    return { ok: true, data: undefined };
  } catch (e) {
    return toActionError(e);
  }
}

// ---------------------------------------------------------------------------
export async function updatePassword(input: unknown): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = resetSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  try {
    const supabase = await createClient();
    const { data: claims } = await supabase.auth.getClaims();
    const userId = claims?.claims?.sub;
    if (!userId) return { ok: false, error: "Nuoroda nebegalioja. Paprašykite naujos slaptažodžio atkūrimo nuorodos." };
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) {
      return { ok: false, error: error.message.toLowerCase().includes("different") ? "Naujas slaptažodis turi skirtis nuo senojo." : "Nepavyko pakeisti slaptažodžio. Bandykite dar kartą." };
    }
    return { ok: true, data: { redirectTo: await homeFor(userId) }, message: "Slaptažodis pakeistas" };
  } catch (e) {
    return toActionError(e);
  }
}

// ---------------------------------------------------------------------------
export async function acceptInvitation(input: unknown): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = inviteAcceptSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  try {
    const ip = await clientIp();
    if (!(await rateLimit(`invite:${ip}`, 10, 3600))) {
      return { ok: false, error: "Per daug bandymų. Bandykite vėliau." };
    }
    const admin = createAdminClient();
    const { data: invitation } = await admin
      .from("invitations")
      .select("*")
      .eq("token_hash", hashToken(parsed.data.token))
      .maybeSingle();

    if (!invitation || invitation.accepted_at || invitation.revoked_at || new Date(invitation.expires_at) < new Date()) {
      return { ok: false, error: "Pakvietimas negalioja arba jau panaudotas." };
    }

    const { data: created, error } = await admin.auth.admin.createUser({
      email: invitation.email,
      password: parsed.data.password,
      email_confirm: true,
      user_metadata: { full_name: parsed.data.full_name },
      app_metadata: { initial_status: "active" },
    });
    if (error || !created.user) {
      if (error?.message?.toLowerCase().includes("already")) {
        return { ok: false, error: "Paskyra su šiuo el. pašto adresu jau sukurta. Prisijunkite." };
      }
      return { ok: false, error: "Nepavyko sukurti paskyros. Bandykite dar kartą." };
    }

    await admin
      .from("invitations")
      .update({ accepted_at: new Date().toISOString(), accepted_user_id: created.user.id })
      .eq("id", invitation.id);

    const supabase = await createClient();
    await supabase.auth.signInWithPassword({ email: invitation.email, password: parsed.data.password });
    return { ok: true, data: { redirectTo: "/app/dashboard" } };
  } catch (e) {
    return toActionError(e);
  }
}
