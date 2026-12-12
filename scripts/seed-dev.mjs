#!/usr/bin/env node
/**
 * Vietinės kūrimo aplinkos bandomieji naudotojai (NENAUDOKITE gamyboje).
 *   node --env-file=.env.local scripts/seed-dev.mjs
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url?.includes("127.0.0.1") && !url?.includes("localhost")) {
  console.error("Šis skriptas skirtas tik vietinei aplinkai.");
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false } });

const users = [
  { email: "admin@pagalba.test", password: "Admin12345", full_name: "Administratorius Testas", admin: true },
  { email: "ona@pagalba.test", password: "Mokytoja123", full_name: "Ona Petraitienė" },
  { email: "jonas@pagalba.test", password: "Mokytojas123", full_name: "Jonas Kazlauskas" },
];

for (const u of users) {
  const { data, error } = await supabase.auth.admin.createUser({
    email: u.email,
    password: u.password,
    email_confirm: true,
    user_metadata: { full_name: u.full_name },
    app_metadata: { initial_status: "active" },
  });
  const id = data?.user?.id ?? (await supabase.from("profiles").select("id").eq("email", u.email).single()).data?.id;
  if (error && !error.message.toLowerCase().includes("already")) console.error(u.email, error.message);
  await supabase.from("profiles").update({ full_name: u.full_name, role: u.admin ? "admin" : "teacher", account_status: "active" }).eq("id", id);
  console.log("✔", u.email, u.admin ? "(administratorius)" : "(mokytojas)");
}
