import "server-only";
import { z } from "zod";
import { AuthError } from "@/lib/auth";
import type { FormState } from "@/lib/types";

/** Bendras klaidų tvarkymas serverio veiksmams. */
export function toFormError(e: unknown): FormState {
  if (e instanceof AuthError) return { ok: false, error: e.message };
  // Next.js nukreipimai turi būti perduodami toliau.
  if (e && typeof e === "object" && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_")) throw e;
  console.error(e);
  return { ok: false, error: "Įvyko nenumatyta klaida. Bandykite dar kartą." };
}

export function invalid(error: z.ZodError): FormState {
  return { ok: false, error: "Patikrinkite pažymėtus laukus.", fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[]> };
}

/** Duomenų bazės klaida → suprantamas pranešimas. Mūsų SQL funkcijos meta lietuviškas klaidas. */
export function dbError(error: { message: string; code?: string } | null, fallback = "Nepavyko išsaugoti. Bandykite dar kartą."): FormState {
  if (!error) return { ok: false, error: fallback };
  if (["P0001", "P0002", "22023"].includes(error.code ?? "") || (error.code === "42501" && /[ąčęėįšųūž]/i.test(error.message))) {
    return { ok: false, error: error.message };
  }
  if (error.code === "42501") return { ok: false, error: "Neturite teisių atlikti šio veiksmo." };
  if (error.code === "23514") return { ok: false, error: "Neteisingi duomenys. Patikrinkite laukus." };
  console.error("db error", error);
  return { ok: false, error: fallback };
}

/** Formos lauko reikšmė kaip eilutė. */
export const str = (fd: FormData, key: string) => {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
};
