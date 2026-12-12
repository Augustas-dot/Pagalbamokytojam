#!/usr/bin/env node
/**
 * Pirmojo administratoriaus sukūrimas (arba esamo naudotojo paaukštinimas).
 *
 * Naudojimas:
 *   node --env-file=.env.local scripts/create-admin.mjs admin@mokykla.lt "Vardas Pavardė"
 *
 * Slaptažodis paprašomas interaktyviai (arba ADMIN_PASSWORD aplinkos kintamuoju).
 * Naudoja SUPABASE_SECRET_KEY – paleiskite tik saugioje aplinkoje.
 */
import { createClient } from "@supabase/supabase-js";
import { createInterface } from "node:readline/promises";
import { stdin, stdout, exit } from "node:process";

const [, , emailArg, ...nameParts] = process.argv;
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!emailArg || !url || !key) {
  console.error("Naudojimas: node --env-file=.env.local scripts/create-admin.mjs <el. paštas> \"<Vardas Pavardė>\"");
  console.error("Reikalingi NEXT_PUBLIC_SUPABASE_URL ir SUPABASE_SECRET_KEY.");
  exit(1);
}

const email = emailArg.trim().toLowerCase();
const fullName = nameParts.join(" ").trim() || "Administratorius";
const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function findUser(email) {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const u = data.users.find((x) => x.email?.toLowerCase() === email);
    if (u) return u;
    if (data.users.length < 200) return null;
  }
  return null;
}

let user = await findUser(email);
if (!user) {
  let password = process.env.ADMIN_PASSWORD;
  if (!password) {
    const rl = createInterface({ input: stdin, output: stdout });
    password = await rl.question("Slaptažodis naujam administratoriui (bent 8 simboliai, raidės ir skaičiai): ");
    rl.close();
  }
  if (!password || password.length < 8 || !/\d/.test(password) || !/[a-z]/i.test(password)) {
    console.error("Slaptažodis per silpnas.");
    exit(1);
  }
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
    app_metadata: { initial_status: "active" },
  });
  if (error) {
    console.error("Nepavyko sukurti naudotojo:", error.message);
    exit(1);
  }
  user = data.user;
  console.log("Sukurtas naudotojas", email);
}

const { error } = await supabase.from("profiles").update({ role: "admin", account_status: "active", full_name: fullName }).eq("id", user.id);
if (error) {
  console.error("Nepavyko suteikti administratoriaus rolės:", error.message);
  exit(1);
}
console.log(`✔ ${email} dabar yra administratorius.`);
