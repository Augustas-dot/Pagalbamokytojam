import "server-only";

/** Tik serveryje naudojami kintamieji. */
export function serverEnv() {
  const secretKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secretKey) {
    throw new Error("Trūksta SUPABASE_SECRET_KEY (serverio raktas). Žr. .env.example");
  }
  return {
    supabaseSecretKey: secretKey,
    cronSecret: process.env.CRON_SECRET ?? "",
    smtp: process.env.SMTP_HOST
      ? {
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT ?? 587),
          secure: process.env.SMTP_SECURE === "true",
          user: process.env.SMTP_USER || undefined,
          password: process.env.SMTP_PASSWORD || undefined,
          from: process.env.EMAIL_FROM ?? "PAGALBA <no-reply@example.com>",
        }
      : null,
  };
}
