"use server";

import { revalidatePath } from "next/cache";
import { requireActor } from "@/lib/auth";
import { dbError, invalid, str, toFormError } from "@/lib/actions";
import { profileSchema } from "@/lib/schemas/forms";
import type { FormState } from "@/lib/types";

/** Naudotojas gali keisti tik vardą, pavardę ir klasę (stulpelių teisės DB). */
export async function updateProfile(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const { supabase, profile } = await requireActor();
    const parsed = profileSchema.safeParse({ first_name: str(fd, "first_name"), last_name: str(fd, "last_name"), class_name: str(fd, "class_name") });
    if (!parsed.success) return invalid(parsed.error);
    const { error } = await supabase.from("profiles").update(parsed.data).eq("id", profile.id);
    if (error) return dbError(error);
    revalidatePath("/", "layout");
    return { ok: true, message: "Profilis atnaujintas." };
  } catch (e) {
    return toFormError(e);
  }
}
