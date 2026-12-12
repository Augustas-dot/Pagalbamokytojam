import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { serverEnv } from "@/lib/server-env";
import { publicEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * El. pašto siuntimas (NEBŪTINA funkcija). Jei SMTP nesukonfigūruotas,
 * funkcijos nieko nedaro ir grąžina false – visa sistema veikia toliau.
 */
export function isEmailConfigured() {
  return serverEnv().smtp !== null;
}

let transporter: Transporter | null = null;

function getTransporter() {
  const smtp = serverEnv().smtp;
  if (!smtp) return null;
  transporter ??= nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: smtp.user ? { user: smtp.user, pass: smtp.password } : undefined,
    // Nepasiekiamas SMTP neturi „pakabinti“ serverio funkcijos (audito MAIL-02).
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return transporter;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
}

type EmailOptions = { to: string; subject: string; text: string; actionUrl?: string; actionLabel?: string; platformName?: string };
type SendResult = { ok: true } | { ok: false; retry: boolean };

export async function sendEmail(opts: EmailOptions) {
  return (await deliver(opts)).ok;
}

/**
 * Laikina klaida (ryšys, laiko riba, 4xx) – verta bandyti vėliau;
 * nuolatinė (5xx, pvz., neegzistuojantis gavėjas) – ne.
 */
function isRetryable(e: unknown) {
  const err = e as { responseCode?: number; code?: string };
  if (typeof err?.responseCode === "number") return err.responseCode < 500;
  return true;
}

/** Laiško logotipas (public/email): PNG, nes Gmail ir Outlook nerodo SVG. */
const EMAIL_LOGO_PATH = "/email/pagalba-logotipas.png";

/**
 * Laiško antraštė. Žodženklis „pagalba“ rodomas tik tol, kol platforma taip
 * vadinasi (kaip ir programoje); pervadinus – pavadinimas tekstu. Jei laiškų
 * programa paveikslėlius blokuoja, matomas alt tekstas tuo pačiu stiliumi.
 */
function emailHeader(name: string) {
  if (name.trim().toLowerCase() !== "pagalba") return escapeHtml(name);
  const src = escapeHtml(`${publicEnv.siteUrl}${EMAIL_LOGO_PATH}`);
  return `<img src="${src}" width="144" height="40" alt="${escapeHtml(name)}" style="display:block;width:144px;height:40px;border:0;outline:none;text-decoration:none;font-weight:700;font-size:15px;letter-spacing:.04em;color:#2d5bd8">`;
}

export function renderEmailHtml(opts: EmailOptions) {
  const name = opts.platformName ?? "PAGALBA";
  return `<!doctype html><html lang="lt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${escapeHtml(opts.subject)}</title></head><body style="margin:0;background:#f6f6f3;font-family:Inter,Arial,sans-serif;color:#1b2130">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e7e6e1;border-radius:16px;padding:32px">
<tr><td style="font-weight:700;font-size:15px;letter-spacing:.04em;color:#2d5bd8">${emailHeader(name)}</td></tr>
<tr><td style="padding-top:20px;font-size:20px;font-weight:700">${escapeHtml(opts.subject)}</td></tr>
<tr><td style="padding-top:12px;font-size:15px;line-height:1.6;color:#4a5263;white-space:pre-line">${escapeHtml(opts.text)}</td></tr>
${opts.actionUrl ? `<tr><td style="padding-top:24px"><a href="${escapeHtml(opts.actionUrl)}" style="display:inline-block;background:#2d5bd8;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:600;font-size:15px">${escapeHtml(opts.actionLabel ?? "Atidaryti")}</a></td></tr>` : ""}
<tr><td style="padding-top:28px;font-size:12px;color:#8a909c">Šis laiškas išsiųstas automatiškai. Pranešimų nustatymus galite keisti savo paskyroje.</td></tr>
</table></td></tr></table></body></html>`;
}

async function deliver(opts: EmailOptions): Promise<SendResult> {
  const t = getTransporter();
  const smtp = serverEnv().smtp;
  if (!t || !smtp) return { ok: false, retry: false };
  const html = renderEmailHtml(opts);

  try {
    await t.sendMail({ from: smtp.from, to: opts.to, subject: opts.subject, text: `${opts.text}${opts.actionUrl ? `\n\n${opts.actionUrl}` : ""}`, html });
    return { ok: true };
  } catch (e) {
    // Gavėjo adreso į žurnalą nerašome (BDAR – duomenų kiekio mažinimas).
    console.error("email send failed", e instanceof Error ? e.message : e);
    return { ok: false, retry: isRetryable(e) };
  }
}

/**
 * Išsiunčia el. laiškus apie naujus platformos pranešimus naudotojams,
 * kurie to nori. Pranešimas pirmiausia „užrezervuojamas“ (emailed_at),
 * kad nebūtų siunčiamas du kartus. Nepavykus dėl laikinos klaidos,
 * rezervacija atšaukiama ir laiškas bandomas siųsti vėliau (kito veiksmo
 * ar kasdienės priežiūros metu, iki 24 val.).
 */
export async function dispatchPendingEmails() {
  if (!isEmailConfigured()) return 0;
  const admin = createAdminClient();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const { data: pending } = await admin
    .from("notifications")
    .select("id")
    .is("emailed_at", null)
    .gte("created_at", since)
    .order("created_at")
    .limit(50);
  if (!pending?.length) return 0;

  const { data: claimed } = await admin
    .from("notifications")
    .update({ emailed_at: new Date().toISOString() })
    .in("id", pending.map((p) => p.id))
    .is("emailed_at", null)
    .select("id, title, content, related_request_id, profiles!inner(email, role, email_notifications, account_status)");
  if (!claimed?.length) return 0;

  const { data: settings } = await admin.from("app_settings").select("platform_name").eq("id", 1).maybeSingle();
  let sent = 0;
  const retry: string[] = [];
  let transportDown = false;
  for (const n of claimed) {
    const p = n.profiles;
    if (!p || !p.email_notifications || p.account_status !== "active") continue;
    // SMTP nepasiekiamas – likusių nebandome, grąžiname į eilę.
    if (transportDown) {
      retry.push(n.id);
      continue;
    }
    const base = p.role === "admin" ? "/admin/requests/" : "/app/requests/";
    const url = n.related_request_id ? `${publicEnv.siteUrl}${base}${n.related_request_id}` : `${publicEnv.siteUrl}/`;
    const res = await deliver({
      to: p.email,
      subject: n.title,
      text: n.content,
      actionUrl: url,
      actionLabel: "Peržiūrėti užklausą",
      platformName: settings?.platform_name,
    });
    if (res.ok) sent++;
    else if (res.retry) {
      retry.push(n.id);
      transportDown = true;
    }
  }
  if (retry.length) {
    const { error } = await admin.from("notifications").update({ emailed_at: null }).in("id", retry);
    if (error) console.error("email requeue failed", error.message);
  }
  return sent;
}
