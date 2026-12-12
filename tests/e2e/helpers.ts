import { expect, type Browser, type Page } from "@playwright/test";

export const USERS = {
  admin: { email: "admin@pagalba.test", password: "Admin12345" },
  ona: { email: "ona@pagalba.test", password: "Mokytoja123" },
  jonas: { email: "jonas@pagalba.test", password: "Mokytojas123" },
} as const;

export async function login(page: Page, who: keyof typeof USERS) {
  await page.goto("/login");
  await page.getByLabel("El. pašto adresas").fill(USERS[who].email);
  await page.getByLabel("Slaptažodis", { exact: true }).fill(USERS[who].password);
  await page.getByRole("button", { name: "Prisijungti" }).click();
  await expect(page).toHaveURL(who === "admin" ? /\/admin\/dashboard/ : /\/app\/dashboard/);
}

type StorageState = Awaited<ReturnType<import("@playwright/test").BrowserContext["storageState"]>>;
const sessions = new Map<string, StorageState>();

/**
 * Naujas naršyklės kontekstas su prisijungusiu naudotoju. Seansas
 * pernaudojamas, nes prisijungimai ribojami (apsauga nuo piktnaudžiavimo).
 */
export async function newSession(browser: Browser, who: keyof typeof USERS, options: Parameters<Browser["newContext"]>[0] = {}) {
  const cached = sessions.get(who);
  const context = await browser.newContext({ ...options, storageState: cached });
  const page = await context.newPage();
  if (cached) {
    await page.goto(who === "admin" ? "/admin/dashboard" : "/app/dashboard");
    if (!page.url().includes("/login")) return { context, page };
  }
  await login(page, who);
  sessions.set(who, await context.storageState());
  return { context, page };
}

/** Trumpas, bet tikras WAV failas (1 s tylos su tonu) – groja naršyklėje. */
export function wavBuffer(seconds = 1, freq = 440) {
  const rate = 8000;
  const samples = rate * seconds;
  const buf = Buffer.alloc(44 + samples * 2);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + samples * 2, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) buf.writeInt16LE(Math.round(Math.sin((2 * Math.PI * freq * i) / rate) * 8000), 44 + i * 2);
  return buf;
}

/** Puslapis neturi horizontalaus slinkimo (mobiliesiems). */
export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, "horizontalus perpildymas").toBeLessThanOrEqual(1);
}
