import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().min(1, "Įveskite el. pašto adresą").email("Neteisingas el. pašto adresas").max(254);

export const passwordSchema = z
  .string()
  .min(8, "Bent 8 simboliai")
  .max(72, "Ne daugiau kaip 72 simboliai")
  .regex(/[A-Za-zĄČĘĖĮŠŲŪŽąčęėįšųūž]/, "Turi būti bent viena raidė")
  .regex(/\d/, "Turi būti bent vienas skaičius");

export const nameSchema = z.string().trim().min(1, "Privalomas laukas").max(60, "Per ilgas").regex(/^[\p{L}][\p{L}\s'’-]*$/u, "Naudokite tik raides");

export const classSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(1, "Įveskite klasę")
  .max(12, "Per ilga")
  .regex(/^[\p{L}\d\s.-]+$/u, "Pvz. 3A, IIb, 4 kl.");

export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, "Įveskite slaptažodį") });

export const registerSchema = z
  .object({
    first_name: nameSchema,
    last_name: nameSchema,
    email: emailSchema,
    class_name: classSchema,
    password: passwordSchema,
    password_confirm: z.string(),
  })
  .refine((v) => v.password === v.password_confirm, { path: ["password_confirm"], message: "Slaptažodžiai nesutampa" });

export const resetSchema = z
  .object({ password: passwordSchema, password_confirm: z.string() })
  .refine((v) => v.password === v.password_confirm, { path: ["password_confirm"], message: "Slaptažodžiai nesutampa" });

export function fieldErrors(error: z.ZodError) {
  return z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
}

export const changePasswordSchema = z
  .object({ current_password: z.string().min(1, "Įveskite dabartinį slaptažodį"), password: passwordSchema, password_confirm: z.string() })
  .refine((v) => v.password === v.password_confirm, { path: ["password_confirm"], message: "Slaptažodžiai nesutampa" })
  .refine((v) => v.password !== v.current_password, { path: ["password"], message: "Naujas slaptažodis turi skirtis nuo dabartinio" });
