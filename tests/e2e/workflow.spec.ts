import { test, expect, type Page } from "@playwright/test";
import { USERS, newSession, wavBuffer } from "./helpers";

/**
 * Visas darbo ciklas tarp mokytojo ir administratoriaus su tikra duomenų baze
 * ir tikra failų saugykla. Testai vykdomi nuosekliai.
 */
test.describe.configure({ mode: "serial" });

const stamp = Date.now().toString(36);
const TITLE = `Kalėdų šventės muzika ${stamp}`;
const NOTE = `Vidinė pastaba ${stamp} – mokytojas neturi matyti`;
let requestUrl = "";
let requestId = "";
let requestNumber = "";
let fileUrl = "";

async function waitUploads(page: Page, count: number) {
  await expect(page.getByText("Įkelta", { exact: true })).toHaveCount(count, { timeout: 60_000 });
}

test("mokytojas pateikia muzikos užklausą su keliais failais ir nuoroda", async ({ browser }) => {
  const { context, page } = await newSession(browser, "ona");
  await page.goto("/app/requests/new");
  await page.getByRole("radio", { name: /Muzikos redagavimas/ }).click();

  await page.getByLabel("Užklausos pavadinimas").fill(TITLE);
  await page.getByLabel("Kam reikalinga ši muzika?").fill("Šokio pasirodymui");
  await page.getByText("Muzikos sujungimas", { exact: true }).click();
  await page.getByText("Sujungti dvi dainas", { exact: true }).click();
  await page.getByText("Vokalo pašalinimas arba sumažinimas", { exact: true }).click();
  await page.getByText("Sumažinti vokalo garsumą", { exact: true }).click();

  // Slankiklis: vokalo stiprumas
  const slider = page.getByRole("slider");
  await expect(slider).toBeVisible();
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");

  await page.getByRole("button", { name: "Toliau" }).click();
  await expect(page.getByText("Žingsnis 3 iš 4", { exact: true })).toBeAttached();

  // Failai: du garso failai + nuoroda
  await page.locator('input[type="file"]').first().setInputFiles([
    { name: "1 daina.wav", mimeType: "audio/wav", buffer: wavBuffer(1, 440) },
    { name: "2 daina.wav", mimeType: "audio/wav", buffer: wavBuffer(1, 660) },
  ]);
  await waitUploads(page, 2);
  // Eiliškumo keitimas
  await page.getByRole("button", { name: "Perkelti žemyn: 1 daina.wav" }).click();
  await page.getByLabel("Nuoroda", { exact: true }).fill("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  await page.getByLabel(/Aprašymas/).last().fill("Trečia daina");
  await page.getByRole("button", { name: "Pridėti", exact: true }).click();
  await expect(page.getByRole("list", { name: "Pridėtos nuorodos" })).toContainText("Trečia daina");

  await page.getByRole("button", { name: "Toliau" }).click();
  await expect(page.getByRole("heading", { name: "Peržiūrėkite užklausą" })).toBeVisible();
  await expect(page.getByText(TITLE)).toBeVisible();
  await page.getByRole("button", { name: "Pateikti užklausą" }).click();

  requestNumber = (await page.getByTestId("request-number").innerText()).trim();
  expect(requestNumber).toMatch(/^PG-\d{4}-\d{4,}$/);
  await page.getByRole("link", { name: "Peržiūrėti užklausą" }).click();
  await expect(page).toHaveURL(/\/app\/requests\/[0-9a-f-]{36}$/);
  requestUrl = page.url();
  requestId = requestUrl.split("/").pop()!;

  fileUrl = (await page.getByRole("link", { name: "Atsisiųsti: 2 daina.wav" }).getAttribute("href")) ?? "";
  expect(fileUrl).toMatch(/^\/api\/files\/request\/[0-9a-f-]{36}/);
  // Savininkas gauna trumpai galiojančią pasirašytą nuorodą
  const own = await page.request.get(fileUrl, { maxRedirects: 0 });
  expect(own.status()).toBe(302);
  expect(own.headers()["location"]).toMatch(/token=/);

  // Failų eiliškumas išsaugotas (2 daina pirma)
  const names = await page.getByText(/\d daina\.wav/).allInnerTexts();
  expect(names[0]).toContain("2 daina.wav");

  // Žinutė administratoriui
  await page.getByRole("textbox", { name: "Žinutė" }).fill("Labas! Ar spėsite iki penktadienio?");
  await page.getByRole("button", { name: "Siųsti" }).click();
  await expect(page.getByRole("list", { name: "Žinutės" })).toContainText("Ar spėsite iki penktadienio?");
  await context.close();
});

test("kitas mokytojas negali pasiekti užklausos ar jos failų", async ({ browser }) => {
  const { context, page } = await newSession(browser, "jonas");
  // Dėl srautinio atvaizdavimo (loading.tsx) HTTP būsena gali būti 200, todėl tikriname turinį.
  await page.goto(`/app/requests/${requestId}`);
  await expect(page.getByRole("heading", { name: "Puslapis nerastas" })).toBeVisible();
  expect(await page.content()).not.toContain(TITLE);
  // Bandymas atsisiųsti failą tiesiogiai per API
  const fileRes = await page.request.get(fileUrl, { maxRedirects: 0 });
  expect([403, 404]).toContain(fileRes.status());
  expect(fileRes.headers()["location"]).toBeUndefined();
  // Administratoriaus sritis neprieinama
  await page.goto("/admin/dashboard");
  await expect(page).toHaveURL(/\/app\/dashboard/);
  await context.close();
});

test("administratorius apdoroja užklausą: būsena, pastaba, rezultatas V1", async ({ browser }) => {
  const { context, page } = await newSession(browser, "admin");
  await page.goto("/admin/requests");
  await page.getByRole("searchbox").fill(requestNumber);
  await expect(page).toHaveURL(new RegExp(`q=${requestNumber}`));
  await page.getByRole("link", { name: TITLE }).first().click();
  await expect(page).toHaveURL(new RegExp(`/admin/requests/${requestId}`));

  // Mato mokytojo žinutę ir pradinius failus
  await expect(page.getByText("Ar spėsite iki penktadienio?")).toBeVisible();
  await expect(page.getByText("2 daina.wav")).toBeVisible();

  // Būsena + žinutė mokytojui
  await page.getByLabel("Būsena", { exact: true }).selectOption("in_progress");
  await page.getByLabel("Žinutė mokytojui (nebūtina)").fill("Pradedu darbą, spėsiu.");
  await page.getByRole("button", { name: "Pakeisti būseną" }).click();
  await expect(page.getByText("Pradedu darbą, spėsiu.").first()).toBeVisible();

  // Vidinė pastaba
  await page.getByLabel("Nauja vidinė pastaba").fill(NOTE);
  await page.getByRole("button", { name: "Pridėti pastabą" }).click();
  await expect(page.getByText(NOTE)).toBeVisible();

  // Rezultatas V1
  await page.getByRole("button", { name: "Įkelti rezultatą" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator('input[type="file"]').setInputFiles({ name: "rezultatas-v1.wav", mimeType: "audio/wav", buffer: wavBuffer(2, 523) });
  await waitUploads(page, 1);
  await dialog.getByLabel("Aprašymas mokytojui (nebūtina)").fill("Pirmoji versija.");
  await dialog.getByRole("button", { name: "Išsaugoti ir pranešti" }).click();
  await expect(page.locator("#results").getByText("rezultatas-v1.wav", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Būsena", { exact: true })).toHaveValue("ready_for_review");
  await context.close();
});

test("mokytojas mato rezultatą, perklauso, atsisiunčia ir prašo pakeitimų; nemato vidinių pastabų", async ({ browser }) => {
  const { context, page } = await newSession(browser, "ona");
  // Pranešimas apie paruoštą rezultatą
  await page.goto("/app/notifications");
  await expect(page.getByText(/rezultat/i).first()).toBeVisible();

  await page.goto(requestUrl);
  await expect(page.getByText(NOTE)).toHaveCount(0);
  const html = await page.content();
  expect(html).not.toContain(NOTE);

  await expect(page.locator("#results")).toContainText("rezultatas-v1.wav");
  // Garso grotuvas su tikru failu
  const audio = page.locator("#results audio").first();
  await expect(audio).toHaveAttribute("src", /\/api\/files\/deliverable\//);
  // Metaduomenys įkeliami per pasirašytą nuorodą – trukmė ~2 s
  await expect.poll(async () => audio.evaluate((a: HTMLAudioElement) => a.duration || 0), { timeout: 15_000 }).toBeGreaterThan(1.5);
  await page.locator("#results").getByRole("button", { name: /^Groti: rezultatas-v1\.wav/ }).click();
  await expect(page.locator("#results").getByRole("button", { name: /^Pristabdyti: rezultatas-v1\.wav/ })).toBeVisible();

  // Atsisiuntimas per autorizuotą, riboto galiojimo nuorodą
  const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#results").getByRole("link", { name: "Atsisiųsti: rezultatas-v1.wav" }).click()]);
  expect(download.suggestedFilename()).toBe("rezultatas-v1.wav");

  await page.getByRole("button", { name: "Prašyti pakeitimų" }).click();
  await page.getByLabel("Ką reikėtų pakeisti?").fill("Vokalas vis dar per garsus antrame priedainyje.");
  await page.getByRole("button", { name: "Siųsti prašymą" }).click();
  await expect(page.getByRole("list", { name: "Žinutės" })).toContainText("Pakeitimų prašymas");
  await context.close();
});

test("administratorius įkelia galutinę V2 versiją, V1 išlieka", async ({ browser }) => {
  const { context, page } = await newSession(browser, "admin");
  await page.goto(`/admin/requests/${requestId}`);
  await expect(page.getByText("Vokalas vis dar per garsus antrame priedainyje.")).toBeVisible();
  await page.getByRole("button", { name: "Įkelti rezultatą" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("spinbutton", { name: "Versija" })).toHaveValue("2");
  await dialog.locator('input[type="file"]').setInputFiles({ name: "rezultatas-final.wav", mimeType: "audio/wav", buffer: wavBuffer(2, 587) });
  await waitUploads(page, 1);
  await dialog.getByRole("switch", { name: "Galutinė versija (Final)" }).click();
  await expect(dialog.getByRole("switch", { name: "Galutinė versija (Final)" })).toHaveAttribute("aria-checked", "true");
  await dialog.getByRole("button", { name: "Išsaugoti ir pranešti" }).click();
  await expect(page.locator("#results").getByText("Final (V2)", { exact: true })).toBeVisible();
  await expect(page.locator("#results").getByText("rezultatas-v1.wav", { exact: true })).toBeVisible();
  await context.close();
});

test("mokytojas patvirtina darbą – užklausa atlikta", async ({ browser }) => {
  const { context, page } = await newSession(browser, "ona");
  await page.goto(requestUrl);
  await expect(page.locator("#results").getByText("Final (V2)", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Darbas atliktas ir tinkamas" }).click();
  await page.getByLabel("Komentaras").fill("Ačiū, puiku!");
  await page.getByRole("button", { name: "Patvirtinti", exact: true }).click();
  await expect(page.getByRole("list", { name: "Žinutės" })).toContainText("Darbas patvirtintas");
  await page.goto("/app/requests?filter=completed");
  await expect(page.getByText(TITLE)).toBeVisible();
  await context.close();
});

test("administratoriaus kalendorius, mokytojai, nustatymai ir CSV veikia", async ({ browser }) => {
  const { context, page } = await newSession(browser, "admin");
  await page.goto("/admin/calendar");
  await expect(page.getByRole("heading", { name: "Kalendorius" })).toBeVisible();
  await page.getByRole("link", { name: "Savaitė" }).click();
  await expect(page).toHaveURL(/view=week/);

  await page.goto("/admin/teachers");
  await expect(page.getByText(USERS.ona.email)).toBeVisible();

  // Pakvietimas – sukuriama vienkartinė nuoroda
  const inviteEmail = `kviestinis-${stamp}@pagalba.test`;
  await page.getByRole("button", { name: "Pakviesti mokytoją" }).click();
  await page.getByLabel("Vardas ir pavardė").fill("Kviestinė Mokytoja");
  await page.getByLabel("El. pašto adresas").fill(inviteEmail);
  await page.getByRole("button", { name: "Sukurti pakvietimą" }).click();
  const link = await page.getByLabel("Pakvietimo nuoroda").inputValue();
  expect(link).toMatch(/\/invite\/[A-Za-z0-9_-]{20,}/);
  await page.getByRole("button", { name: "Baigti" }).click();
  await expect(page.getByText(inviteEmail)).toBeVisible();

  // Pakvietimo priėmimas naujame naršyklės kontekste
  const guest = await browser.newContext();
  const gp = await guest.newPage();
  await gp.goto(new URL(link).pathname);
  await gp.getByLabel("Sukurkite slaptažodį").fill("NaujasSlapt1");
  await gp.getByLabel(/Pakartokite slaptažodį/).fill("NaujasSlapt1");
  await gp.getByRole("checkbox").check({ force: true });
  await gp.getByRole("button", { name: /Sukurti paskyrą|Priimti/ }).click();
  await expect(gp).toHaveURL(/\/app\/dashboard/);
  await guest.close();

  // CSV eksportas
  const csv = await page.request.get("/api/admin/export?status=all");
  expect(csv.status()).toBe(200);
  expect(await csv.text()).toContain(requestNumber);

  await page.goto("/admin/settings");
  await expect(page.getByLabel("Platformos pavadinimas")).toHaveValue(/.+/);
  await context.close();
});
