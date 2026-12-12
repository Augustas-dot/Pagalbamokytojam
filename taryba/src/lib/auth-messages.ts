/** Supabase Auth klaidos → aiškūs lietuviški pranešimai. */
export function authErrorMessage(error: { message?: string; code?: string; status?: number }) {
  const m = (error.message ?? "").toLowerCase();
  const code = error.code ?? "";
  if (code === "invalid_credentials" || m.includes("invalid login")) return "Neteisingas el. pašto adresas arba slaptažodis.";
  if (code === "email_not_confirmed" || m.includes("not confirmed")) return "El. pašto adresas dar nepatvirtintas. Paspauskite nuorodą laiške, kurį gavote registruodamiesi.";
  if (code === "user_already_exists" || m.includes("already registered")) return "Paskyra su šiuo el. pašto adresu jau yra. Prisijunkite arba atkurkite slaptažodį.";
  if (code === "weak_password" || m.includes("password should")) return "Slaptažodis per silpnas. Naudokite bent 8 simbolius, raides ir skaičius.";
  if (code === "same_password") return "Naujas slaptažodis turi skirtis nuo senojo.";
  if (code === "over_request_rate_limit" || code === "over_email_send_rate_limit" || error.status === 429) return "Per daug bandymų. Palaukite kelias minutes ir bandykite dar kartą.";
  if (code === "signup_disabled") return "Registracija šiuo metu išjungta.";
  if (m.includes("database error saving new user") || code === "unexpected_failure") return "Registracija nepavyko: registracija šiuo metu uždaryta arba naudojamas ne gimnazijos el. pašto adresas.";
  return "Įvyko klaida. Bandykite dar kartą.";
}
