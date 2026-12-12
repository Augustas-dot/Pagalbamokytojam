"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActor } from "@/lib/auth";
import { dbErrorMessage, queueEmailDispatch, toActionError } from "@/lib/actions";
import { createAdminClient } from "@/lib/supabase/admin";
import { DELIVERABLES_BUCKET, REQUEST_FILES_BUCKET, removeObjects, verifyStagedFile } from "@/lib/storage";
import { collectRequestFilePaths, runRetention } from "@/lib/retention";
import { getSettings } from "@/lib/settings";
import { stagedFileSchema } from "@/lib/requests/schemas";
import { emailSchema, fullNameSchema } from "@/lib/auth-schemas";
import { generateToken, hashToken } from "@/lib/tokens";
import { isEmailConfigured, sendEmail } from "@/lib/email";
import { publicEnv } from "@/lib/env";
import { UUID_RE } from "@/lib/files";
import { STATUS_ORDER } from "@/lib/status";
import type { ActionResult, RequestPriority, RequestStatus } from "@/lib/types";

const idSchema = z.string().regex(UUID_RE, "Neteisingas identifikatorius");

function revalidateRequest(id: string) {
  revalidatePath(`/admin/requests/${id}`);
  revalidatePath(`/app/requests/${id}`);
  revalidatePath("/admin", "layout");
  revalidatePath("/app", "layout");
}

function zodMessage(e: unknown) {
  return e instanceof z.ZodError ? (e.issues[0]?.message ?? "Neteisingi duomenys") : null;
}

// ---------------------------------------------------------------------------
// Užklausų valdymas
// ---------------------------------------------------------------------------
const statusSchema = z.enum(STATUS_ORDER as [RequestStatus, ...RequestStatus[]]);

export async function updateRequestStatus(requestId: string, status: string, message?: string): Promise<ActionResult> {
  try {
    const { supabase, profile } = await requireActor("admin");
    const id = idSchema.parse(requestId);
    const next = statusSchema.parse(status);
    const note = (message ?? "").trim().slice(0, 5000);

    const { error } = await supabase.from("requests").update({ status: next }).eq("id", id);
    if (error) return { ok: false, error: dbErrorMessage(error, "Nepavyko pakeisti būsenos.") };

    if (note) {
      await supabase.from("messages").insert({ request_id: id, sender_id: profile.id, message: note });
    }
    queueEmailDispatch();
    revalidateRequest(id);
    return { ok: true, data: undefined, message: "Būsena pakeista" };
  } catch (e) {
    const m = zodMessage(e);
    return m ? { ok: false, error: m } : toActionError(e);
  }
}

const metaSchema = z.object({
  priority: z.enum(["low", "normal", "high", "urgent"] as [RequestPriority, ...RequestPriority[]]),
  due_date: z.string().refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Neteisinga data"),
});

export async function updateRequestMeta(requestId: string, input: unknown): Promise<ActionResult> {
  try {
    const { supabase } = await requireActor("admin");
    const id = idSchema.parse(requestId);
    const data = metaSchema.parse(input);
    const { data: req } = await supabase.from("requests").select("category").eq("id", id).single();
    const update: { priority: RequestPriority; due_date: string | null; event_date?: string | null } = { priority: data.priority, due_date: data.due_date || null };
    if (req?.category === "event" && data.due_date) update.event_date = data.due_date;
    const { error } = await supabase.from("requests").update(update).eq("id", id);
    if (error) return { ok: false, error: "Nepavyko išsaugoti." };
    queueEmailDispatch();
    revalidateRequest(id);
    return { ok: true, data: undefined, message: "Išsaugota" };
  } catch (e) {
    const m = zodMessage(e);
    return m ? { ok: false, error: m } : toActionError(e);
  }
}

export async function addInternalNote(requestId: string, note: string): Promise<ActionResult> {
  try {
    const { supabase, profile } = await requireActor("admin");
    const id = idSchema.parse(requestId);
    const text = z.string().trim().min(1, "Parašykite pastabą").max(5000).parse(note);
    const { error } = await supabase.from("internal_notes").insert({ request_id: id, admin_id: profile.id, note: text });
    if (error) return { ok: false, error: "Nepavyko išsaugoti pastabos." };
    revalidatePath(`/admin/requests/${id}`);
    return { ok: true, data: undefined, message: "Pastaba išsaugota" };
  } catch (e) {
    const m = zodMessage(e);
    return m ? { ok: false, error: m } : toActionError(e);
  }
}

export async function deleteInternalNote(noteId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireActor("admin");
    const { data } = await supabase.from("internal_notes").delete().eq("id", idSchema.parse(noteId)).select("request_id").maybeSingle();
    if (data) revalidatePath(`/admin/requests/${data.request_id}`);
    return { ok: true, data: undefined };
  } catch (e) {
    return toActionError(e);
  }
}

// ---------------------------------------------------------------------------
// Rezultatai
// ---------------------------------------------------------------------------
const deliverableSchema = z.object({
  files: z.array(stagedFileSchema).min(1, "Įkelkite bent vieną failą").max(20),
  version_number: z.number().int().min(1).max(99),
  is_final: z.boolean(),
  description: z.string().trim().max(2000).default(""),
  set_ready: z.boolean().default(true),
});

export async function registerDeliverables(requestId: string, input: unknown): Promise<ActionResult<{ count: number }>> {
  try {
    const { supabase, profile } = await requireActor("admin");
    const id = idSchema.parse(requestId);
    const data = deliverableSchema.parse(input);

    const { data: request } = await supabase.from("requests").select("id, status").eq("id", id).maybeSingle();
    if (!request) return { ok: false, error: "Užklausa nerasta." };

    const settings = await getSettings();
    const maxBytes = settings.max_upload_mb * 1024 * 1024;
    const verified = [];
    for (const f of data.files) {
      const res = await verifyStagedFile(DELIVERABLES_BUCKET, f, { ownerId: profile.id, folder: id, maxBytes });
      if (!res.ok) return { ok: false, error: res.error };
      verified.push(res);
    }

    const { error } = await supabase.from("deliverables").insert(
      verified.map((f) => ({
        request_id: id,
        uploaded_by: profile.id,
        file_name: f.name,
        storage_path: f.path,
        file_type: f.type,
        file_size: f.size,
        version_number: data.version_number,
        is_final: data.is_final,
        description: data.description || null,
      })),
    );
    if (error) return { ok: false, error: "Nepavyko išsaugoti rezultatų." };

    if (data.set_ready && request.status !== "ready_for_review" && request.status !== "completed") {
      await supabase.from("requests").update({ status: "ready_for_review" }).eq("id", id);
    }

    queueEmailDispatch();
    revalidateRequest(id);
    return { ok: true, data: { count: verified.length }, message: "Rezultatai įkelti – mokytojas gavo pranešimą" };
  } catch (e) {
    const m = zodMessage(e);
    return m ? { ok: false, error: m } : toActionError(e);
  }
}

export async function deleteDeliverable(deliverableId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireActor("admin");
    const { data } = await supabase.from("deliverables").delete().eq("id", idSchema.parse(deliverableId)).select("request_id, storage_path").maybeSingle();
    if (!data) return { ok: false, error: "Failas nerastas." };
    await removeObjects(DELIVERABLES_BUCKET, [data.storage_path]);
    revalidateRequest(data.request_id);
    return { ok: true, data: undefined, message: "Rezultato failas ištrintas" };
  } catch (e) {
    return toActionError(e);
  }
}

// ---------------------------------------------------------------------------
// Ištrynimas (duomenų saugojimo tvarka)
// ---------------------------------------------------------------------------
export async function deleteRequest(requestId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireActor("admin");
    const id = idSchema.parse(requestId);
    // Pirma surenkame kelius, tada triname įrašą ir tik po to – failus.
    // Jei trynimas nepavyktų, failai neturi dingti (audito DB-04).
    const paths = await collectRequestFilePaths([id]);
    const { error } = await supabase.from("requests").delete().eq("id", id);
    if (error) return { ok: false, error: "Nepavyko ištrinti užklausos." };
    await removeObjects(REQUEST_FILES_BUCKET, paths.requestFiles);
    await removeObjects(DELIVERABLES_BUCKET, paths.deliverables);
    revalidatePath("/admin", "layout");
    revalidatePath("/app", "layout");
    return { ok: true, data: undefined, message: "Užklausa ir jos failai ištrinti" };
  } catch (e) {
    return toActionError(e);
  }
}

/** Ištrina failus užklausų, kurios užbaigtos/atšauktos seniau nei nustatyta saugojimo trukmė. */
export async function purgeExpiredFiles(): Promise<ActionResult<{ requests: number; files: number }>> {
  try {
    await requireActor("admin");
    const settings = await getSettings();
    if (!settings.file_retention_days) return { ok: false, error: "Failų saugojimo trukmė nenustatyta." };
    const result = await runRetention(settings.file_retention_days);
    revalidatePath("/admin", "layout");
    return { ok: true, data: result, message: `Išvalyta failų: ${result.files}` };
  } catch (e) {
    return toActionError(e);
  }
}

// ---------------------------------------------------------------------------
// Mokytojai ir pakvietimai
// ---------------------------------------------------------------------------
const inviteSchema = z.object({ email: emailSchema, full_name: fullNameSchema });

export async function inviteTeacher(input: unknown): Promise<ActionResult<{ link: string; emailed: boolean }>> {
  try {
    const { profile } = await requireActor("admin");
    const parsed = inviteSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Patikrinkite laukus.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
    const admin = createAdminClient();

    const { data: existing } = await admin.from("profiles").select("id").eq("email", parsed.data.email).maybeSingle();
    if (existing) return { ok: false, error: "Naudotojas su šiuo el. pašto adresu jau užregistruotas." };

    // Ankstesni nepanaudoti pakvietimai tam pačiam adresui atšaukiami.
    await admin.from("invitations").update({ revoked_at: new Date().toISOString() }).eq("email", parsed.data.email).is("accepted_at", null).is("revoked_at", null);

    const token = generateToken();
    const { error } = await admin.from("invitations").insert({
      email: parsed.data.email,
      full_name: parsed.data.full_name,
      token_hash: hashToken(token),
      invited_by: profile.id,
      expires_at: new Date(Date.now() + 14 * 86_400_000).toISOString(),
    });
    if (error) return { ok: false, error: "Nepavyko sukurti pakvietimo." };

    const link = `${publicEnv.siteUrl}/invite/${token}`;
    const settings = await getSettings();
    const emailed = isEmailConfigured()
      ? await sendEmail({
          to: parsed.data.email,
          subject: `Kvietimas prisijungti prie ${settings.platform_name}`,
          text: `Sveiki, ${parsed.data.full_name}!\n\nJūs pakviesti naudotis platforma ${settings.platform_name}, kurioje galite pateikti pagalbos užklausas, stebėti jų eigą ir gauti rezultatus.\n\nNuoroda galioja 14 dienų.`,
          actionUrl: link,
          actionLabel: "Susikurti paskyrą",
          platformName: settings.platform_name,
        })
      : false;

    revalidatePath("/admin/teachers");
    return { ok: true, data: { link, emailed }, message: emailed ? "Pakvietimas išsiųstas el. paštu" : "Pakvietimas sukurtas" };
  } catch (e) {
    return toActionError(e);
  }
}

export async function revokeInvitation(invitationId: string): Promise<ActionResult> {
  try {
    await requireActor("admin");
    const admin = createAdminClient();
    await admin.from("invitations").update({ revoked_at: new Date().toISOString() }).eq("id", idSchema.parse(invitationId)).is("accepted_at", null);
    revalidatePath("/admin/teachers");
    return { ok: true, data: undefined, message: "Pakvietimas atšauktas" };
  } catch (e) {
    return toActionError(e);
  }
}

export async function setAccountStatus(userId: string, status: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireActor("admin");
    const id = idSchema.parse(userId);
    const next = z.enum(["active", "pending", "suspended"]).parse(status);
    const { error } = await supabase.rpc("admin_set_account_status", { p_user_id: id, p_status: next });
    if (error) return { ok: false, error: dbErrorMessage(error, "Nepavyko pakeisti paskyros būsenos.") };
    revalidatePath("/admin/teachers");
    revalidatePath(`/admin/teachers/${id}`);
    return { ok: true, data: undefined, message: next === "active" ? "Prieiga suteikta" : "Prieiga apribota" };
  } catch (e) {
    return toActionError(e);
  }
}

/**
 * Mokytojo paskyros ir visų jo duomenų ištrynimas (BDAR 17 str. – teisė būti
 * pamirštam; audito GDPR-01). Ištrinama: Auth paskyra, profilis, užklausos,
 * žinutės, pranešimai, istorija (kaskadiškai) ir visi susiję failai.
 * Patvirtinimui reikia įvesti mokytojo el. pašto adresą.
 */
export async function deleteTeacherAccount(userId: string, confirmEmail: string): Promise<ActionResult> {
  try {
    const { profile } = await requireActor("admin");
    const id = idSchema.parse(userId);
    if (id === profile.id) return { ok: false, error: "Savo paskyros ištrinti negalima." };
    const admin = createAdminClient();

    const { data: teacher } = await admin.from("profiles").select("id, email, role").eq("id", id).maybeSingle();
    if (!teacher || teacher.role !== "teacher") return { ok: false, error: "Mokytojas nerastas." };
    if (confirmEmail.trim().toLowerCase() !== teacher.email.toLowerCase()) {
      return { ok: false, error: "Įvestas el. pašto adresas nesutampa." };
    }

    const { data: requests, error: re } = await admin.from("requests").select("id").eq("user_id", id);
    if (re) return { ok: false, error: "Nepavyko ištrinti paskyros." };
    const paths = await collectRequestFilePaths((requests ?? []).map((r) => r.id));

    // Neprisegti mokytojo įkėlimai jo aplanke.
    const own: string[] = [];
    const { data: folders } = await admin.storage.from(REQUEST_FILES_BUCKET).list(id, { limit: 1000 });
    for (const folder of folders ?? []) {
      const { data: items } = await admin.storage.from(REQUEST_FILES_BUCKET).list(`${id}/${folder.name}`, { limit: 100 });
      (items ?? []).forEach((it) => own.push(`${id}/${folder.name}/${it.name}`));
    }

    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) return { ok: false, error: "Nepavyko ištrinti paskyros." };

    await removeObjects(REQUEST_FILES_BUCKET, [...new Set([...paths.requestFiles, ...own])]);
    await removeObjects(DELIVERABLES_BUCKET, paths.deliverables);
    console.info("teacher account deleted", { by: profile.id, requests: requests?.length ?? 0 });

    revalidatePath("/admin", "layout");
    return { ok: true, data: undefined, message: "Paskyra ir visi duomenys ištrinti" };
  } catch (e) {
    const m = zodMessage(e);
    return m ? { ok: false, error: m } : toActionError(e);
  }
}

// ---------------------------------------------------------------------------
// Nustatymai
// ---------------------------------------------------------------------------
const settingsSchema = z.object({
  platform_name: z.string().trim().min(1, "Įveskite pavadinimą").max(60),
  tagline: z.string().trim().max(160),
  logo_url: z
    .string()
    .trim()
    .refine((v) => v === "" || /^https:\/\/[^\s]+$/.test(v), "Logotipo adresas turi prasidėti https://"),
  support_email: z
    .string()
    .trim()
    .refine((v) => v === "" || z.email().safeParse(v).success, "Neteisingas el. pašto adresas"),
  organization_name: z.string().trim().max(160),
  allow_registration: z.boolean(),
  require_approval: z.boolean(),
  max_upload_mb: z.number().int().min(1, "Mažiausiai 1 MB").max(5000, "Daugiausiai 5000 MB"),
  file_retention_days: z.number().int().min(30, "Mažiausiai 30 dienų").max(3650).nullable(),
  request_prefix: z.string().trim().regex(/^[A-Z]{1,6}$/, "1–6 didžiosios lotyniškos raidės"),
});

export async function updateSettings(input: unknown): Promise<ActionResult> {
  try {
    const { supabase } = await requireActor("admin");
    const parsed = settingsSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Patikrinkite laukus.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
    const d = parsed.data;
    const { error } = await supabase
      .from("app_settings")
      .update({
        ...d,
        logo_url: d.logo_url || null,
        support_email: d.support_email || null,
        organization_name: d.organization_name || null,
      })
      .eq("id", 1);
    if (error) return { ok: false, error: "Nepavyko išsaugoti nustatymų." };

    // Saugyklos segmentų dydžio riba – tikrasis serverio apribojimas.
    const admin = createAdminClient();
    const bytes = d.max_upload_mb * 1024 * 1024;
    for (const bucket of [REQUEST_FILES_BUCKET, DELIVERABLES_BUCKET]) {
      const { data: b } = await admin.storage.getBucket(bucket);
      if (b) {
        const { error: be } = await admin.storage.updateBucket(bucket, { public: false, fileSizeLimit: bytes, allowedMimeTypes: b.allowed_mime_types ?? undefined });
        if (be) {
          // Pvz., nemokamas Supabase planas leidžia ne daugiau kaip 50 MB.
          // Nesutampanti riba klaidintų mokytojus (audito UX-05).
          console.error("bucket update failed", bucket, be.message);
          const current = b.file_size_limit ? Math.floor(Number(b.file_size_limit) / 1024 / 1024) : null;
          if (current) await supabase.from("app_settings").update({ max_upload_mb: current }).eq("id", 1);
          revalidatePath("/", "layout");
          return { ok: false, error: `Nustatymai išsaugoti, tačiau failų saugykla neleidžia ${d.max_upload_mb} MB ribos${current ? ` – palikta ${current} MB` : ""}. Patikrinkite Supabase plano failų dydžio ribą.` };
        }
      }
    }

    revalidatePath("/", "layout");
    return { ok: true, data: undefined, message: "Nustatymai išsaugoti" };
  } catch (e) {
    return toActionError(e);
  }
}
