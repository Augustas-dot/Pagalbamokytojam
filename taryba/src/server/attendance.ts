"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActor } from "@/lib/auth";
import { can } from "@/lib/roles";
import { dbError, toFormError } from "@/lib/actions";

const entriesSchema = z
  .array(
    z.object({
      profile_id: z.uuid(),
      status: z.enum(["present", "absent", "excused", "late", "unmarked"]),
      note: z.string().trim().max(300).default(""),
    }),
  )
  .max(500);

/**
 * Išsaugo lankomumą. Teisės tikrinamos čia (vaidmuo) IR duomenų bazės
 * funkcijoje save_attendance (kiekvienam nariui atskirai).
 */
export async function saveAttendance(eventId: string, entries: unknown): Promise<{ ok: boolean; error?: string; message?: string; changed?: number }> {
  try {
    const { supabase } = await requireActor(can.viewStats);
    const parsed = entriesSchema.safeParse(entries);
    if (!parsed.success || !z.uuid().safeParse(eventId).success) return { ok: false, error: "Neteisingi lankomumo duomenys." };
    const { data, error } = await supabase.rpc("save_attendance", { p_event: eventId, p_entries: parsed.data });
    if (error) return { ok: false, error: dbError(error, "Nepavyko išsaugoti lankomumo.")?.error };
    revalidatePath("/", "layout");
    return { ok: true, changed: data ?? 0, message: data ? `Lankomumas išsaugotas (pakeitimų: ${data}).` : "Pakeitimų nebuvo." };
  } catch (e) {
    const r = toFormError(e);
    return { ok: false, error: r?.error ?? "Įvyko klaida." };
  }
}
