import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

/**
 * Slaptažodžio atkūrimas su tikru el. laišku (vietinis Mailpit).
 * Praleidžiama, jei Mailpit nepasiekiamas.
 */
const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
try {
  process.loadEnvFile(".env.local");
} catch {}

test("slaptažodžio atkūrimas el. paštu", async ({ page, request }) => {
  const ping = await request.get(`${MAILPIT}/api/v1/info`).catch(() => null);
  test.skip(!ping?.ok(), "Mailpit nepasiekiamas");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const service = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

  const email = `atkurimas-${randomUUID().slice(0, 8)}@pagalba.test`;
  const { data, error } = await service.auth.admin.createUser({ email, password: "SenasSlapt1", email_confirm: true, user_metadata: { full_name: "Atkūrimo Testas" }, app_metadata: { initial_status: "active" } });
  expect(error).toBeNull();

  try {
    await page.goto("/forgot-password");
    await page.getByLabel("El. pašto adresas").fill(email);
    await page.getByRole("button", { name: "Siųsti atkūrimo nuorodą" }).click();
    await expect(page.getByText(/nuorod/i).first()).toBeVisible();

    // Laukiame laiško ir ištraukiame nuorodą
    let link = "";
    await expect
      .poll(
        async () => {
          const res = await request.get(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`);
          const list = await res.json();
          if (!list.messages?.length) return false;
          const msg = await (await request.get(`${MAILPIT}/api/v1/message/${list.messages[0].ID}`)).json();
          const m = /href="([^"]+)"/.exec(msg.HTML ?? "") ?? /(https?:\/\/\S+)/.exec(msg.Text ?? "");
          link = (m?.[1] ?? "").replace(/&amp;/g, "&");
          return Boolean(link);
        },
        { timeout: 30_000 },
      )
      .toBe(true);

    await page.goto(link);
    await expect(page).toHaveURL(/\/reset-password/);
    await page.getByLabel("Naujas slaptažodis").fill("NaujasSlapt2");
    await page.getByLabel("Pakartokite slaptažodį").fill("NaujasSlapt2");
    await page.getByRole("button", { name: "Išsaugoti slaptažodį" }).click();
    await expect(page).toHaveURL(/\/app\/dashboard/);

    // Senas slaptažodis nebetinka, naujas – tinka
    const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
    expect((await anon.auth.signInWithPassword({ email, password: "SenasSlapt1" })).error).not.toBeNull();
    expect((await anon.auth.signInWithPassword({ email, password: "NaujasSlapt2" })).error).toBeNull();
  } finally {
    await service.auth.admin.deleteUser(data!.user!.id);
  }
});

test("neegzistuojančiam adresui atsakymas toks pats (neatskleidžiama, ar paskyra yra)", async ({ page }) => {
  await page.goto("/forgot-password");
  await page.getByLabel("El. pašto adresas").fill(`nera-${randomUUID().slice(0, 6)}@pagalba.test`);
  await page.getByRole("button", { name: "Siųsti atkūrimo nuorodą" }).click();
  await expect(page.getByText(/nuorod/i).first()).toBeVisible();
});
