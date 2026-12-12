/**
 * Aplinkos kintamieji. Vieši (NEXT_PUBLIC_*) gali būti naudojami naršyklėje,
 * serverio kintamieji – tik per `serverEnv()` iš serverio modulių.
 */
function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Trūksta aplinkos kintamojo ${name}. Žr. .env.example`);
  }
  return value;
}

export const publicEnv = {
  supabaseUrl: required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseKey: required(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  ),
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
};
