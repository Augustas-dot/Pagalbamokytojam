import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().min(1, "Įveskite el. pašto adresą").email("Neteisingas el. pašto adresas").max(254);

export const passwordSchema = z
  .string()
  .min(8, "Slaptažodis turi būti bent 8 simbolių")
  .max(72, "Slaptažodis per ilgas")
  .refine((v) => /[a-zA-ZąčęėįšųūžĄČĘĖĮŠŲŪŽ]/.test(v) && /\d/.test(v), "Slaptažodyje turi būti raidžių ir skaičių");

export const fullNameSchema = z.string().trim().min(2, "Įveskite vardą ir pavardę").max(120, "Per ilgas vardas");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Įveskite slaptažodį").max(200),
});

export const registerSchema = z
  .object({
    full_name: fullNameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirm: z.string(),
    accept: z.literal(true, { error: "Turite sutikti su taisyklėmis ir privatumo politika" }),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Slaptažodžiai nesutampa" });

export const forgotSchema = z.object({ email: emailSchema });

export const resetSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Slaptažodžiai nesutampa" });

export const inviteAcceptSchema = z
  .object({
    token: z.string().min(20).max(200),
    full_name: fullNameSchema,
    password: passwordSchema,
    confirm: z.string(),
    accept: z.literal(true, { error: "Turite sutikti su taisyklėmis ir privatumo politika" }),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Slaptažodžiai nesutampa" });

/** Leidžiami tik vidiniai nukreipimai („/app/...“), ne išoriniai adresai. */
export function safeNextPath(next: string | null | undefined) {
  if (!next || next.length > 2000 || !next.startsWith("/")) return null;
  // Valdymo simboliai (tab, \n, \r) ir „\“ URL analizatoriaus pašalinami ar
  // paverčiami „/“, todėl „/\t/evil.com“ taptų „//evil.com“ (audito SEC-02).
  if (/[\u0000-\u001f\u007f\\]/.test(next)) return null;
  try {
    const base = "http://pagalba.invalid";
    const url = new URL(next, base);
    if (url.origin !== base) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}
