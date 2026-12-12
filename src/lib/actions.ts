import "server-only";
import { after } from "next/server";
import { AuthError } from "@/lib/auth";
import { dispatchPendingEmails } from "@/lib/email";
import type { ActionResult } from "@/lib/types";

/** Bendras klaidų tvarkymas serverio veiksmams. */
export function toActionError(e: unknown, fallback = "Įvyko nenumatyta klaida. Bandykite dar kartą."): ActionResult<never> {
  if (e instanceof AuthError) return { ok: false, error: e.message };
  // Next.js nukreipimai ir pan. turi būti perduodami toliau.
  if (e && typeof e === "object" && "digest" in e && typeof (e as { digest: unknown }).digest === "string" && (e as { digest: string }).digest.startsWith("NEXT_")) {
    throw e;
  }
  console.error(e);
  return { ok: false, error: fallback };
}

/** Supabase/PostgREST klaidos pranešimas naudotojui. */
export function dbErrorMessage(error: { message: string; code?: string } | null, fallback: string) {
  if (!error) return fallback;
  // Mūsų SQL funkcijos meta lietuviškas klaidas – jas galima rodyti.
  if (error.code === "P0002" || error.code === "22023" || error.code === "42501") {
    return /[ąčęėįšųūž]/i.test(error.message) || /^[A-ZĄČĘĖĮŠŲŪŽ]/.test(error.message) ? error.message : fallback;
  }
  return fallback;
}

/** Po atsakymo naudotojui išsiunčia el. laiškus (jei sukonfigūruota). */
export function queueEmailDispatch() {
  after(async () => {
    try {
      await dispatchPendingEmails();
    } catch (e) {
      console.error("email dispatch failed", e);
    }
  });
}
