import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { USERS, newSession, wavBuffer } from "./helpers";

/**
 * Plati funkcijų aprėptis: visos kategorijos, atšaukimas, papildoma medžiaga,
 * priedai, realus laikas, el. laiškai, registracija su patvirtinimu,
 * sustabdymas, prekės ženklas, priminimai, failų saugojimo terminas, prieinamumas.
 */
test.describe.configure({ mode: "serial" });

try {
  process.loadEnvFile(".env.local");
} catch {}
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const service = createClient(SUPABASE_URL, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
const stamp = Date.now().toString(36);

function vilniusDate(offsetDays: number) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Vilnius" }).format(new Date());
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

async function profileId(email: string) {
  const { data } = await service.from("profiles").select("id").eq("email", email).single();
  return data!.id as string;
}

async function startWizard(page: Page, category: RegExp) {
  await page.goto("/app/requests/new");
  // Ankstesnis juodraštis neturi trukdyti
  const discard = page.getByRole("button", { name: /Pradėti iš naujo|Atmesti/ });
  if (await discard.isVisible().catch(() => false)) await discard.click();
  await page.getByRole("radio", { name: category }).click();
}

async function finishWizard(page: Page) {
  await page.getByRole("button", { name: "Toliau" }).click();
  await expect(page.getByText("Žingsnis 3 iš 4", { exact: true })).toBeAttached();
  await page.getByRole("button", { name: "Toliau" }).click();
  await expect(page.getByRole("heading", { name: "Peržiūrėkite užklausą" })).toBeVisible();
  await page.getByRole("button", { name: "Pateikti užklausą" }).click();
  const number = (await page.getByTestId("request-number").innerText()).trim();
  expect(number).toMatch(/^PG-\d{4}-\d{4,}$/);
  await page.getByRole("link", { name: "Peržiūrėti užklausą" }).click();
  await expect(page).toHaveURL(/\/app\/requests\/[0-9a-f-]{36}$/);
  return { number, id: page.url().split("/").pop()! };
}

const created: Record<string, { number: string; id: string }> = {};

// Sukurti duomenys pašalinami, kad pakartotiniai paleidimai neužterštų DB.
test.afterAll(async () => {
  const ids = Object.values(created).map((r) => r.id);
  if (!ids.length) return;
  const { data: files } = await service.from("request_files").select("storage_path").in("request_id", ids);
  const { data: delivs } = await service.from("deliverables").select("storage_path").in("request_id", ids);
  if (files?.length) await service.storage.from("request-files").remove(files.map((f) => f.storage_path));
  if (delivs?.length) await service.storage.from("deliverables").remove(delivs.map((f) => f.storage_path));
  await service.from("requests").delete().in("id", ids);
});
const EVENT_DATE = vilniusDate(3);

test("mokytojas pateikia visų kitų kategorijų užklausas", async ({ browser }) => {
  const { context, page } = await newSession(browser, "ona");

  // Renginys
  await startWizard(page, /Renginių techninis aptarnavimas/);
  await page.getByLabel("Renginio pavadinimas").fill(`Kalėdinis koncertas ${stamp}`);
  await page.getByLabel("Renginio data").fill(EVENT_DATE);
  await page.getByLabel("Pradžios laikas").fill("17:00");
  await page.getByLabel("Numatoma pabaiga").fill("19:00");
  await page.getByLabel("Renginio vieta").fill("Aktų salė");
  await page.getByLabel("Renginio pobūdis").selectOption("concert");
  await page.getByText("Reikalingas DJ", { exact: true }).click();
  await page.getByLabel("Telefono numeris").fill("+370 600 00000");
  created.event = await finishWizard(page);
  await expect(page.getByText("Aktų salė").first()).toBeVisible();

  // Kompiuteris
  await startWizard(page, /Pagalba su kompiuteriu/);
  await page.getByText("Kompiuteris neveikia", { exact: true }).click();
  await page.getByLabel("Trumpas pavadinimas").fill(`Neveikia projektorius ${stamp}`);
  await page.getByLabel("Problemos aprašymas").fill("Projektorius nerodo vaizdo prijungus kompiuterį per HDMI.");
  await page.getByLabel("Kur yra įrenginys?").fill("204 kabinetas");
  created.computer = await finishWizard(page);

  // Programos
  await startWizard(page, /Programos ir skaitmeniniai/);
  await page.getByLabel("Užklausos pavadinimas").fill(`Canva pamoka ${stamp}`);
  await page.getByText("Canva", { exact: true }).click();
  await page.getByText("Išmokti naudotis funkcija", { exact: true }).click();
  await page.getByLabel("Ko jums reikia?").fill("Noriu išmokti kurti animuotas skaidres.");
  created.software = await finishWizard(page);

  // Dokumentai
  await startWizard(page, /Dokumentai ir prezentacijos/);
  await page.getByLabel("Užklausos pavadinimas").fill(`Prezentacija tėvams ${stamp}`);
  await page.getByText("„PowerPoint“ prezentacijos tvarkymas", { exact: true }).click();
  await page.getByLabel("Koks turi būti rezultatas?").fill("10 skaidrių, mokyklos spalvos.");
  created.documents = await finishWizard(page);

  // Kita
  await startWizard(page, /Kita užklausa/);
  await page.getByLabel("Užklausos pavadinimas").fill(`Kita pagalba ${stamp}`);
  await page.getByRole("textbox", { name: "Aprašymas", exact: true }).fill("Reikia pagalbos sutvarkyti klasės el. dienyno nustatymus.");
  created.other = await finishWizard(page);

  await page.goto("/app/requests");
  for (const r of Object.values(created)) await expect(page.getByText(r.number)).toBeVisible();
  await context.close();
});

test("renginys matomas administratoriaus kalendoriuje ir priminimas sukuriamas", async ({ browser }) => {
  const { context, page } = await newSession(browser, "admin");
  await page.goto(`/admin/calendar?view=week&date=${EVENT_DATE}`);
  await expect(page.getByRole("link", { name: new RegExp(`Kalėdinis koncertas ${stamp}`) }).first()).toBeVisible();
  await context.close();

  // Kasdienis pg_cron darbas: priminimas renginiams per 2 d. – perkeliame datą į rytojų
  await service.from("requests").update({ event_date: vilniusDate(1) }).eq("id", created.event.id);
  const { data: count, error } = await service.rpc("send_event_reminders");
  expect(error).toBeNull();
  expect(count).toBeGreaterThanOrEqual(1);
  const { data: notes } = await service.from("notifications").select("user_id, type").eq("related_request_id", created.event.id).eq("type", "event_upcoming");
  expect(notes!.some((n) => n.user_id !== null)).toBe(true);
  // Antrą kartą tas pats renginys neprimenamas
  const { data: again } = await service.rpc("send_event_reminders");
  const { data: notes2 } = await service.from("notifications").select("id").eq("related_request_id", created.event.id).eq("type", "event_upcoming");
  expect(notes2!.length).toBe(notes!.length);
  expect(again).toBeGreaterThanOrEqual(0);
});

test("mokytojas papildo užklausą failu ir nuoroda, administratorius atsako su priedu realiu laiku", async ({ browser }) => {
  const teacher = await newSession(browser, "ona");
  const t = teacher.page;
  await t.goto(`/app/requests/${created.computer.id}`);

  await t.getByRole("button", { name: "Pridėti failų" }).click();
  const dlg = t.getByRole("dialog");
  await dlg.locator('input[type="file"]').setInputFiles({ name: "klaida.png", mimeType: "image/png", buffer: Buffer.from("89504e470d0a1a0a0000000d4948445200000001000000010806000000", "hex") });
  await expect(dlg.getByText("Įkelta", { exact: true })).toBeVisible({ timeout: 30_000 });
  await dlg.getByLabel("Komentaras").fill("Ekrano nuotrauka");
  await dlg.getByRole("button", { name: "Pridėti prie užklausos" }).click();
  await expect(t.getByText("klaida.png").first()).toBeVisible();

  await t.getByRole("button", { name: "Pridėti nuorodą" }).click();
  await t.getByRole("dialog").getByLabel("Nuoroda").fill("https://example.com/instrukcija");
  await t.getByRole("dialog").getByRole("button", { name: "Pridėti nuorodą" }).click();
  await expect(t.getByText("https://example.com/instrukcija")).toBeVisible();

  // Administratorius atsako su priedu – mokytojo puslapis ir varpelis atsinaujina be perkrovimo
  const admin = await newSession(browser, "admin");
  const a = admin.page;
  await a.goto(`/admin/requests/${created.computer.id}`);
  await expect(a.getByText("klaida.png").first()).toBeVisible();
  await expect(a.getByText("https://example.com/instrukcija")).toBeVisible();
  await a.getByRole("button", { name: "Pridėti failą" }).click();
  await a.locator("#messages").locator('input[type="file"]').setInputFiles({ name: "instrukcija.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%âãÏÓ\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF") });
  await expect(a.locator("#messages").getByText("Įkelta", { exact: true })).toBeVisible({ timeout: 30_000 });
  const msg = `Prijunkite per kitą HDMI lizdą ${stamp}`;
  await a.getByRole("textbox", { name: "Žinutė" }).fill(msg);
  await a.getByRole("button", { name: "Siųsti" }).click();
  await expect(a.getByRole("list", { name: "Žinutės" })).toContainText(msg);

  await expect(t.getByRole("list", { name: "Žinutės" })).toContainText(msg, { timeout: 20_000 });
  await expect(t.getByRole("list", { name: "Žinutės" }).getByText("instrukcija.pdf")).toBeVisible();

  // Kai mokytojas kitame puslapyje, naujas pranešimas padidina varpelio skaičių realiu laiku
  // (atidarius pokalbį, jo pranešimai pažymimi perskaitytais – tai numatyta elgsena).
  await t.goto("/app/dashboard");
  const bell = t.getByRole("link", { name: /^Pranešimai/ }).last();
  const unread = async () => Number(/(\d+)/.exec((await bell.textContent()) ?? "")?.[1] ?? 0);
  await expect.poll(unread).toBeGreaterThanOrEqual(0);
  const before = await unread();
  await a.getByRole("textbox", { name: "Žinutė" }).fill(`Ar pavyko? ${stamp}`);
  await a.getByRole("button", { name: "Siųsti" }).click();
  await expect.poll(unread, { timeout: 20_000 }).toBeGreaterThan(before);
  await teacher.context.close();
  await admin.context.close();
});

test("būsenos pakeitimas išsiunčia el. laišką mokytojui", async ({ browser, request }) => {
  const ping = await request.get(`${MAILPIT}/api/v1/info`).catch(() => null);
  test.skip(!ping?.ok(), "Mailpit nepasiekiamas");
  const { context, page } = await newSession(browser, "admin");
  await page.goto(`/admin/requests/${created.documents.id}`);
  await page.getByLabel("Būsena", { exact: true }).selectOption("needs_info");
  await page.getByLabel("Žinutė mokytojui (nebūtina)").fill(`Atsiųskite logotipą ${stamp}`);
  await page.getByRole("button", { name: "Pakeisti būseną" }).click();
  await expect(page.getByText(`Atsiųskite logotipą ${stamp}`).first()).toBeVisible();
  await context.close();

  await expect
    .poll(
      async () => {
        const res = await request.get(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${USERS.ona.email}`)}&limit=20`);
        const list = await res.json();
        return (list.messages ?? []).some((m: { Subject: string; Created: string }) => Date.now() - Date.parse(m.Created) < 120_000);
      },
      { timeout: 30_000 },
    )
    .toBe(true);
});

test("mokytojas atsako į patikslinimą – būsena grįžta svarstyti; atšaukia kitą užklausą", async ({ browser }) => {
  const { context, page } = await newSession(browser, "ona");
  await page.goto(`/app/requests/${created.documents.id}`);
  await expect(page.getByText("Reikia patikslinimo").first()).toBeVisible();
  await page.getByRole("textbox", { name: "Žinutė" }).fill("Logotipą įkėliau į mokyklos Drive.");
  await page.getByRole("button", { name: "Siųsti" }).click();
  await expect(page.getByRole("list", { name: "Žinutės" })).toContainText("Logotipą įkėliau");
  await page.reload();
  await expect(page.getByText("Būsena: Peržiūrima")).toBeVisible();
  const { data: row } = await service.from("requests").select("status").eq("id", created.documents.id).single();
  expect(row?.status).toBe("reviewing");

  await page.goto(`/app/requests/${created.other.id}`);
  await page.getByRole("button", { name: "Atšaukti užklausą" }).click();
  await page.getByLabel("Priežastis").fill("Problema išsisprendė.");
  await page.getByRole("button", { name: "Taip, atšaukti" }).click();
  await expect(page.getByText("Atšaukta").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Atšaukti užklausą" })).toHaveCount(0);
  const { data } = await service.from("requests").select("status").eq("id", created.other.id).single();
  expect(data!.status).toBe("cancelled");
  await context.close();
});

test("atvira registracija su patvirtinimu, vėliau prieigos sustabdymas", async ({ browser }) => {
  const email = `registracija-${stamp}@pagalba.test`;
  const admin = await newSession(browser, "admin");
  const a = admin.page;
  try {
    await a.goto("/admin/settings");
    const reg = a.getByRole("switch", { name: "Leisti savarankišką registraciją" });
    if ((await reg.getAttribute("aria-checked")) !== "true") await reg.click();
    const appr = a.getByRole("switch", { name: "Naujas paskyras tvirtina administratorius" });
    if ((await appr.getAttribute("aria-checked")) !== "true") await appr.click();
    await a.getByRole("button", { name: "Išsaugoti nustatymus" }).click();
    await expect(a.getByText("Nustatymai išsaugoti")).toBeVisible();

    // Naujas mokytojas užsiregistruoja
    const guest = await browser.newContext();
    const g = await guest.newPage();
    await g.goto("/register");
    await g.getByLabel("Vardas ir pavardė").fill("Registruota Mokytoja");
    await g.getByLabel("El. pašto adresas").fill(email);
    await g.locator("#password").fill("Registr123");
    await g.locator("#confirm").fill("Registr123");
    await g.getByRole("checkbox").check({ force: true });
    await g.getByRole("button", { name: "Sukurti paskyrą" }).click();
    await expect(g.getByRole("heading", { name: "Paskyra laukia patvirtinimo" })).toBeVisible();
    await g.goto("/app/requests/new");
    await expect(g).toHaveURL(/account-status/);
    // Registracija niekada nesukuria administratoriaus
    const { data: prof } = await service.from("profiles").select("role, account_status").eq("email", email).single();
    expect(prof).toEqual({ role: "teacher", account_status: "pending" });

    // Administratorius patvirtina
    await a.goto("/admin/teachers?status=pending");
    await a.getByRole("link", { name: /Registruota Mokytoja/ }).click();
    await a.getByRole("button", { name: "Patvirtinti paskyrą" }).click();
    await expect(a.getByRole("button", { name: "Sustabdyti prieigą" })).toBeVisible();

    await g.goto("/app/dashboard");
    await expect(g).toHaveURL(/\/app\/dashboard/);

    // Administratorius sustabdo prieigą
    await a.getByRole("button", { name: "Sustabdyti prieigą" }).click();
    await a.getByRole("button", { name: "Sustabdyti", exact: true }).click();
    await expect(a.getByRole("button", { name: "Atkurti prieigą" })).toBeVisible();
    await g.goto("/app/requests");
    await expect(g).toHaveURL(/account-status/);
    await expect(g.getByRole("heading", { name: "Prieiga apribota" })).toBeVisible();
    await guest.close();
  } finally {
    await service.from("app_settings").update({ allow_registration: false, require_approval: true }).eq("id", 1);
    const { data } = await service.from("profiles").select("id").eq("email", email).maybeSingle();
    if (data) await service.auth.admin.deleteUser(data.id);
    await admin.context.close();
  }
  // Išjungus registraciją forma nebepasiekiama
  const anon = await browser.newContext();
  const p = await anon.newPage();
  await p.goto("/register");
  await expect(p.getByRole("heading", { name: "Registracija išjungta" })).toBeVisible();
  await anon.close();
});

test("platformos pavadinimo keitimas matomas visur", async ({ browser }) => {
  const { context, page } = await newSession(browser, "admin");
  const name = `Mokyklos pagalba ${stamp}`.slice(0, 40);
  try {
    await page.goto("/admin/settings");
    await page.getByLabel("Platformos pavadinimas").fill(name);
    await page.getByRole("button", { name: "Išsaugoti nustatymus" }).click();
    await expect(page.getByText("Nustatymai išsaugoti")).toBeVisible();
    const anon = await browser.newContext();
    const p = await anon.newPage();
    await p.goto("/login");
    await expect(p.getByText(name).first()).toBeVisible();
    await expect(p).toHaveTitle(new RegExp(name));
    await anon.close();
  } finally {
    await service.from("app_settings").update({ platform_name: "PAGALBA" }).eq("id", 1);
    await context.close();
  }
});

test("pasibaigus saugojimo terminui failai ištrinami, užklausa lieka", async ({ browser }) => {
  const ona = await profileId(USERS.ona.email);
  const { data: req } = await service.from("requests").insert({ user_id: ona, title: `Sena užklausa ${stamp}`, category: "other", description: "Senas darbas" }).select("id").single();
  const path = `${ona}/${randomUUID()}/sena-daina.wav`;
  const up = await service.storage.from("request-files").upload(path, wavBuffer(1), { contentType: "audio/wav" });
  expect(up.error).toBeNull();
  await service.from("request_files").insert({ request_id: req!.id, uploaded_by: ona, file_name: "sena-daina.wav", storage_path: path, file_type: "audio/wav", file_size: 16044, file_category: "original" });
  await service.from("requests").update({ status: "completed" }).eq("id", req!.id);
  await service.from("requests").update({ completed_at: new Date(Date.now() - 40 * 86_400_000).toISOString() }).eq("id", req!.id);
  await service.from("app_settings").update({ file_retention_days: 30 }).eq("id", 1);

  const { context, page } = await newSession(browser, "admin");
  try {
    await page.goto("/admin/settings");
    await page.getByRole("button", { name: "Išvalyti pasibaigusio termino failus" }).click();
    await page.getByRole("button", { name: "Išvalyti", exact: true }).click();
    await expect(page.getByText(/Išvalyta: [1-9]\d* failų/)).toBeVisible();

    const { data: gone } = await service.storage.from("request-files").download(path);
    expect(gone).toBeNull();
    const { data: stillThere } = await service.from("requests").select("id").eq("id", req!.id).single();
    expect(stillThere).not.toBeNull();
  } finally {
    await service.from("app_settings").update({ file_retention_days: null }).eq("id", 1);
    await service.from("requests").delete().eq("id", req!.id);
    await context.close();
  }
});

test.describe("prieinamumas (WCAG 2.2 AA, axe)", () => {
  const scan = async (page: Page, path: string) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    const issues = res.violations.map((v) => `${path}: ${v.id} (${v.impact}) – ${v.help} → ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
    return issues;
  };

  test("viešieji, mokytojo ir administratoriaus puslapiai", async ({ browser }) => {
    const issues: string[] = [];
    const anon = await browser.newContext();
    const p = await anon.newPage();
    for (const path of ["/login", "/forgot-password", "/privacy", "/terms"]) issues.push(...(await scan(p, path)));
    await anon.close();

    const t = await newSession(browser, "ona");
    for (const path of ["/app/dashboard", "/app/requests", "/app/requests/new", "/app/notifications", "/app/profile", `/app/requests/${created.computer.id}`])
      issues.push(...(await scan(t.page, path)));
    await t.context.close();

    const a = await newSession(browser, "admin");
    for (const path of ["/admin/dashboard", "/admin/requests?status=all", `/admin/requests/${created.computer.id}`, "/admin/calendar", "/admin/teachers", "/admin/notifications", "/admin/settings"])
      issues.push(...(await scan(a.page, path)));
    await a.context.close();

    expect(issues, issues.join("\n")).toEqual([]);
  });
});
