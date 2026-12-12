"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActor } from "@/lib/auth";
import { fullNameSchema, passwordSchema } from "@/lib/auth-schemas";
import { rateLimit } from "@/lib/rate-limit";
import { toActionError } from "@/lib/actions";
import type { ActionResult } from "@/lib/types";

const profileSchema = z.object({ full_name: fullNameSchema, email_notifications: z.boolean() });

export async function updateProfile(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, profile } = await requireActor();
    const parsed = profileSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Patikrinkite laukus.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
    const { error } = await supabase.from("profiles").update(parsed.data).eq("id", profile.id);
    if (error) return { ok: false, error: "Nepavyko išsaugoti." };
    revalidatePath("/", "layout");
    return { ok: true, data: undefined, message: "Paskyros informacija išsaugota" };
  } catch (e) {
    return toActionError(e);
  }
}

const passwordChangeSchema = z
  .object({ current: z.string().min(1, "Įveskite dabartinį slaptažodį"), password: passwordSchema, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Slaptažodžiai nesutampa" });

export async function changePassword(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, profile } = await requireActor();
    const parsed = passwordChangeSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Patikrinkite laukus.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
    if (!(await rateLimit(`pwchange:${profile.id}`, 5, 900))) return { ok: false, error: "Per daug bandymų. Palaukite." };

    // Patikriname dabartinį slaptažodį.
    const { error: verifyError } = await supabase.auth.signInWithPassword({ email: profile.email, password: parsed.data.current });
    if (verifyError) return { ok: false, error: "Neteisingas dabartinis slaptažodis.", fieldErrors: { current: ["Neteisingas slaptažodis"] } };

    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) return { ok: false, error: error.message.toLowerCase().includes("different") ? "Naujas slaptažodis turi skirtis nuo dabartinio." : "Nepavyko pakeisti slaptažodžio." };
    return { ok: true, data: undefined, message: "Slaptažodis pakeistas" };
  } catch (e) {
    return toActionError(e);
  }
}
