"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActor } from "@/lib/auth";
import { dbErrorMessage, queueEmailDispatch, toActionError } from "@/lib/actions";
import { rateLimit } from "@/lib/rate-limit";
import { REQUEST_FILES_BUCKET, verifyStagedFile } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { flattenIssues, linkSchema, requestInputSchema, stagedFileSchema } from "@/lib/requests/schemas";
import { getSettings } from "@/lib/settings";
import { UUID_RE } from "@/lib/files";
import type { ActionResult } from "@/lib/types";

const idSchema = z.string().regex(UUID_RE, "Neteisingas identifikatorius");

function revalidateRequest(id: string) {
  revalidatePath(`/app/requests/${id}`);
  revalidatePath(`/admin/requests/${id}`);
  revalidatePath("/app", "layout");
  revalidatePath("/admin", "layout");
}

async function verifyFiles(files: z.infer<typeof stagedFileSchema>[], ownerId: string) {
  const settings = await getSettings();
  const maxBytes = settings.max_upload_mb * 1024 * 1024;
  const verified = [];
  for (const f of files) {
    const res = await verifyStagedFile(REQUEST_FILES_BUCKET, f, { ownerId, folder: ownerId, maxBytes });
    if (!res.ok) return { ok: false as const, error: res.error };
    verified.push(res);
  }
  return { ok: true as const, files: verified };
}

// ---------------------------------------------------------------------------
// Naujos užklausos pateikimas
// ---------------------------------------------------------------------------
export async function createRequest(input: unknown): Promise<ActionResult<{ id: string; requestNumber: string }>> {
  try {
    const { supabase, profile } = await requireActor("teacher");

    const parsed = requestInputSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Patikrinkite formoje pažymėtus laukus.", fieldErrors: flattenIssues(parsed.error) };
    }
    const data = parsed.data;

    if (!(await rateLimit(`create-request:${profile.id}`, 20, 3600))) {
      return { ok: false, error: "Pateikėte per daug užklausų per trumpą laiką. Bandykite vėliau." };
    }

    const files = await verifyFiles(data.files, profile.id);
    if (!files.ok) return { ok: false, error: files.error };

    const isEvent = data.category === "event";
    const urgent = data.urgent || (data.category === "computer" && data.details.urgency === "today");

    const { data: created, error } = await supabase
      .from("requests")
      .insert({
        user_id: profile.id,
        title: data.title,
        category: data.category,
        description: data.description,
        priority: urgent ? "high" : "normal",
        due_date: isEvent ? data.details.event_date : data.due_date || null,
        event_date: isEvent ? data.details.event_date : null,
        event_start_time: isEvent ? data.details.start_time : null,
        event_end_time: isEvent && data.details.end_time ? data.details.end_time : null,
        event_location: isEvent ? data.details.location : null,
        form_data: data.details,
      })
      .select("id, request_number")
      .single();

    if (error || !created) {
      console.error("create request failed", error);
      return { ok: false, error: "Nepavyko pateikti užklausos. Bandykite dar kartą." };
    }

    const fileRows = files.files.map((f, i) => ({
      request_id: created.id,
      uploaded_by: profile.id,
      file_name: f.name,
      storage_path: f.path,
      file_type: f.type,
      file_size: f.size,
      file_category: "original",
      sort_order: i,
    }));
    const linkRows = data.links.map((l) => ({ request_id: created.id, url: l.url, label: l.label || null, created_by: profile.id }));

    const [fr, lr] = await Promise.all([
      fileRows.length ? supabase.from("request_files").insert(fileRows) : Promise.resolve({ error: null }),
      linkRows.length ? supabase.from("request_links").insert(linkRows) : Promise.resolve({ error: null }),
    ]);

    if (fr.error || lr.error) {
      console.error("attach files/links failed", fr.error ?? lr.error);
      // Atšaukiame – geriau pateikti iš naujo nei turėti užklausą be failų.
      await createAdminClient().from("requests").delete().eq("id", created.id);
      return { ok: false, error: "Nepavyko išsaugoti failų ar nuorodų. Bandykite dar kartą." };
    }

    queueEmailDispatch();
    revalidatePath("/app", "layout");
    revalidatePath("/admin", "layout");
    return { ok: true, data: { id: created.id, requestNumber: created.request_number } };
  } catch (e) {
    return toActionError(e);
  }
}

// ---------------------------------------------------------------------------
// Papildomi failai ir nuorodos
// ---------------------------------------------------------------------------
export async function addRequestFiles(requestId: string, files: unknown, note?: string): Promise<ActionResult<{ count: number }>> {
  try {
    const { supabase, profile } = await requireActor();
    const id = idSchema.parse(requestId);
    const list = z.array(stagedFileSchema).min(1, "Pasirinkite failus").max(20).parse(files);

    const { data: request } = await supabase.from("requests").select("id, status").eq("id", id).maybeSingle();
    if (!request) return { ok: false, error: "Užklausa nerasta." };
    if (request.status === "cancelled") return { ok: false, error: "Atšauktai užklausai failų pridėti negalima." };

    const verified = await verifyFiles(list, profile.id);
    if (!verified.ok) return { ok: false, error: verified.error };

    const description = note?.trim().slice(0, 1000) || null;
    const { error } = await supabase.from("request_files").insert(
      verified.files.map((f, i) => ({
        request_id: id,
        uploaded_by: profile.id,
        file_name: f.name,
        storage_path: f.path,
        file_type: f.type,
        file_size: f.size,
        file_category: "additional",
        description,
        sort_order: 1000 + i,
      })),
    );
    if (error) return { ok: false, error: "Nepavyko pridėti failų." };

    queueEmailDispatch();
    revalidateRequest(id);
    return { ok: true, data: { count: verified.files.length }, message: "Failai pridėti" };
  } catch (e) {
    return toActionError(e);
  }
}

export async function addRequestLink(requestId: string, input: unknown): Promise<ActionResult> {
  try {
    const { supabase, profile } = await requireActor();
    const id = idSchema.parse(requestId);
    const parsed = linkSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Neteisinga nuoroda" };

    const { error } = await supabase
      .from("request_links")
      .insert({ request_id: id, url: parsed.data.url, label: parsed.data.label || null, created_by: profile.id });
    if (error) return { ok: false, error: "Nepavyko pridėti nuorodos." };

    queueEmailDispatch();
    revalidateRequest(id);
    return { ok: true, data: undefined, message: "Nuoroda pridėta" };
  } catch (e) {
    return toActionError(e);
  }
}

// ---------------------------------------------------------------------------
// Mokytojo sprendimai dėl užklausos
// ---------------------------------------------------------------------------
const commentSchema = z.string().trim().max(5000, "Tekstas per ilgas");

export async function cancelRequest(requestId: string, reason?: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireActor("teacher");
    const id = idSchema.parse(requestId);
    const { error } = await supabase.rpc("teacher_cancel_request", { p_request_id: id, p_reason: commentSchema.parse(reason ?? "") });
    if (error) return { ok: false, error: dbErrorMessage(error, "Nepavyko atšaukti užklausos.") };
    queueEmailDispatch();
    revalidateRequest(id);
    return { ok: true, data: undefined, message: "Užklausa atšaukta" };
  } catch (e) {
    return toActionError(e);
  }
}

export async function acceptRequest(requestId: string, comment?: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireActor("teacher");
    const id = idSchema.parse(requestId);
    const { error } = await supabase.rpc("teacher_accept_request", { p_request_id: id, p_comment: commentSchema.parse(comment ?? "") });
    if (error) return { ok: false, error: dbErrorMessage(error, "Nepavyko patvirtinti rezultato.") };
    queueEmailDispatch();
    revalidateRequest(id);
    return { ok: true, data: undefined, message: "Ačiū! Užklausa pažymėta kaip atlikta" };
  } catch (e) {
    return toActionError(e);
  }
}

export async function requestChanges(requestId: string, comment: string, deliverableId?: string | null): Promise<ActionResult> {
  try {
    const { supabase } = await requireActor("teacher");
    const id = idSchema.parse(requestId);
    const text = commentSchema.min(5, "Aprašykite, ką reikėtų pakeisti").parse(comment);
    const { error } = await supabase.rpc("teacher_request_changes", {
      p_request_id: id,
      p_comment: text,
      p_deliverable_id: deliverableId ? idSchema.parse(deliverableId) : undefined,
    });
    if (error) return { ok: false, error: dbErrorMessage(error, "Nepavyko išsiųsti pakeitimų prašymo.") };
    queueEmailDispatch();
    revalidateRequest(id);
    return { ok: true, data: undefined, message: "Pakeitimų prašymas išsiųstas" };
  } catch (e) {
    if (e instanceof z.ZodError) return { ok: false, error: e.issues[0]?.message ?? "Neteisingi duomenys" };
    return toActionError(e);
  }
}

// ---------------------------------------------------------------------------
// Susirašinėjimas (mokytojas ir administratorius)
// ---------------------------------------------------------------------------
export async function sendMessage(requestId: string, message: string, files: unknown = []): Promise<ActionResult> {
  try {
    const { supabase, profile } = await requireActor();
    const id = idSchema.parse(requestId);
    const list = z.array(stagedFileSchema).max(10).parse(files);
    const text = message.trim() || (list.length ? "Pridėti failai" : "");
    if (!text) return { ok: false, error: "Parašykite žinutę." };
    if (text.length > 5000) return { ok: false, error: "Žinutė per ilga (daugiausia 5000 simbolių)." };

    if (!(await rateLimit(`message:${profile.id}`, 30, 60))) {
      return { ok: false, error: "Siunčiate per daug žinučių. Palaukite minutę." };
    }

    const verified = list.length ? await verifyFiles(list, profile.id) : { ok: true as const, files: [] };
    if (!verified.ok) return { ok: false, error: verified.error };

    const { data: msg, error } = await supabase
      .from("messages")
      .insert({ request_id: id, sender_id: profile.id, message: text })
      .select("id")
      .single();
    if (error || !msg) return { ok: false, error: "Nepavyko išsiųsti žinutės." };

    if (verified.files.length) {
      const { error: fe } = await supabase.from("request_files").insert(
        verified.files.map((f, i) => ({
          request_id: id,
          message_id: msg.id,
          uploaded_by: profile.id,
          file_name: f.name,
          storage_path: f.path,
          file_type: f.type,
          file_size: f.size,
          file_category: "message",
          sort_order: 2000 + i,
        })),
      );
      if (fe) return { ok: false, error: "Žinutė išsiųsta, bet nepavyko pridėti failų." };
    }

    queueEmailDispatch();
    revalidateRequest(id);
    return { ok: true, data: undefined };
  } catch (e) {
    return toActionError(e);
  }
}

export async function markMessagesRead(requestId: string) {
  try {
    const { supabase } = await requireActor();
    await supabase.rpc("mark_request_messages_read", { p_request_id: idSchema.parse(requestId) });
  } catch {
    // nesvarbu
  }
}
