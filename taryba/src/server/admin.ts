"use server";

import { revalidatePath } from "next/cache";
import { requireActor } from "@/lib/auth";
import { can } from "@/lib/roles";
import { dbError, invalid, str, toFormError } from "@/lib/actions";
import { committeeSchema, memberAdminSchema, parseCommittee, settingsSchema } from "@/lib/schemas/forms";
import type { FormState } from "@/lib/types";

/**
 * Nario patvirtinimas, atmetimas, vaidmens / komiteto / būsenos keitimas.
 * Vykdoma per DB funkciją admin_update_member, kuri pati patikrina, ar
 * kviečiantysis yra administratorius (apsauga nuo neautorizuoto keitimo).
 */
export async function updateMember(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const { supabase } = await requireActor(can.admin);
    const parsed = memberAdminSchema.safeParse({ id: str(fd, "id"), role: str(fd, "role"), committee: str(fd, "committee"), status: str(fd, "status") });
    if (!parsed.success) return invalid(parsed.error);
    const v = parsed.data;
    const { error } = await supabase.rpc("admin_update_member", { p_user: v.id, p_role: v.role, p_committee: parseCommittee(v.committee), p_status: v.status });
    if (error) return dbError(error);
    revalidatePath("/", "layout");
    const msg = { active: "Narys aktyvus – pakeitimai išsaugoti.", rejected: "Registracija atmesta.", inactive: "Narys deaktyvuotas.", pending: "Išsaugota." }[v.status];
    return { ok: true, message: msg };
  } catch (e) {
    return toFormError(e);
  }
}

export async function updateCommittee(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const { supabase } = await requireActor(can.admin);
    const parsed = committeeSchema.safeParse({ id: str(fd, "id"), name: str(fd, "name"), description: str(fd, "description") });
    if (!parsed.success) return invalid(parsed.error);
    const { data, error } = await supabase.from("committees").update({ name: parsed.data.name, description: parsed.data.description }).eq("id", parsed.data.id).select("id");
    if (error) return dbError(error);
    if (!data?.length) return { ok: false, error: "Komitetas nerastas." };
    revalidatePath("/", "layout");
    return { ok: true, message: "Komiteto informacija išsaugota." };
  } catch (e) {
    return toFormError(e);
  }
}

export async function updateSettings(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const { supabase } = await requireActor(can.admin);
    const parsed = settingsSchema.safeParse({
      registration_open: fd.get("registration_open") === "on",
      allowed_email_domain: str(fd, "allowed_email_domain"),
      school_year_start: str(fd, "school_year_start"),
      attendance_goal: str(fd, "attendance_goal"),
    });
    if (!parsed.success) return invalid(parsed.error);
    const { error } = await supabase.from("app_settings").update(parsed.data).eq("id", 1);
    if (error) return dbError(error);
    revalidatePath("/", "layout");
    return { ok: true, message: "Nustatymai išsaugoti." };
  } catch (e) {
    return toFormError(e);
  }
}
