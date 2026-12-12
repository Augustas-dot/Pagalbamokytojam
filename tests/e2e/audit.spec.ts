import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { newSession } from "./helpers";

try {
  process.loadEnvFile(".env.local");
} catch {}
const service = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

/**
 * Audito patikros (docs/audit/): 10 ekrano pločių, prieinamumas mažame
 * ekrane ir atvirų dialogų būsenoje, klaviatūros navigacija, Core Web Vitals.
 */
const WIDTHS = [320, 360, 375, 390, 430, 768, 1024, 1280, 1440, 1920];
const TEACHER_PAGES = ["/app/dashboard", "/app/requests", "/app/requests/new", "/app/notifications", "/app/profile"];
const ADMIN_PAGES = ["/admin/dashboard", "/admin/requests?status=all", "/admin/calendar", "/admin/teachers", "/admin/settings"];
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function axe(page: Page, label: string) {
  const res = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  return res.violations.map((v) => `${label}: ${v.id} (${v.impact}) – ${v.help} → ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
}

test("jokio horizontalaus slinkimo 10 ekrano pločių (mokytojas ir administratorius)", async ({ browser }) => {
  const failures: string[] = [];
  for (const who of ["ona", "admin"] as const) {
    const { context, page } = await newSession(browser, who);
    const pages = who === "ona" ? TEACHER_PAGES : ADMIN_PAGES;
    // Pirmos užklausos detalės
    await page.goto(who === "ona" ? "/app/requests?filter=all" : "/admin/requests?status=all");
    const href = await page.locator(`main a[href^="/${who === "ona" ? "app" : "admin"}/requests/"]:not([href$="/new"])`).first().getAttribute("href");
    const all = href ? [...pages, href] : pages;
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of all) {
        await page.goto(path);
        await expect(page.locator("main h1").first()).toBeVisible();
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (overflow > 1) failures.push(`${who} ${width}px ${path}: +${overflow}px`);
      }
    }
    await context.close();
  }
  expect(failures, failures.join("\n")).toEqual([]);
});

test("prieinamumas 320 px ekrane ir atidarytuose dialoguose", async ({ browser }) => {
  const issues: string[] = [];
  const t = await newSession(browser, "ona", { viewport: { width: 320, height: 720 } });
  for (const path of ["/app/dashboard", "/app/requests/new", "/app/profile"]) {
    await t.page.goto(path);
    await t.page.waitForLoadState("networkidle");
    issues.push(...(await axe(t.page, `320px ${path}`)));
  }
  // Mobilusis meniu / pranešimų varpelis
  await t.page.goto("/app/dashboard");
  const bell = t.page.getByRole("button", { name: /Pranešimai/ }).first();
  if (await bell.isVisible()) {
    await bell.click();
    issues.push(...(await axe(t.page, "320px pranešimų meniu")));
  }
  await t.context.close();

  const a = await newSession(browser, "admin");
  await a.page.goto("/admin/teachers");
  await a.page.getByRole("button", { name: "Pakviesti mokytoją" }).click();
  await expect(a.page.getByRole("dialog")).toBeVisible();
  issues.push(...(await axe(a.page, "pakvietimo dialogas")));
  await a.page.keyboard.press("Escape");
  await expect(a.page.getByRole("dialog")).toBeHidden();
  await a.context.close();

  expect(issues, issues.join("\n")).toEqual([]);
});

test("klaviatūra: pirmas Tab – „Pereiti prie turinio“, fokusas matomas", async ({ browser }) => {
  const { context, page } = await newSession(browser, "ona");
  await page.goto("/app/dashboard");
  await page.keyboard.press("Tab");
  const focused = page.locator(":focus");
  await expect(focused).toHaveText("Pereiti prie turinio");
  await expect(focused).toBeVisible();
  await page.keyboard.press("Enter");
  // Kiti Tab paspaudimai pasiekia interaktyvius elementus su matomu fokusu.
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    const outline = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return "none";
      const s = getComputedStyle(el);
      return `${s.outlineStyle}|${s.outlineWidth}|${s.boxShadow}`;
    });
    expect(outline === "none" || /^none\|.*\|none$/.test(outline), `fokusas nematomas: ${outline}`).toBe(false);
  }
  await context.close();
});

test("Core Web Vitals (laboratorinis matavimas): CLS < 0.1, LCP < 2.5 s", async ({ browser }) => {
  const results: string[] = [];
  const measure = async (page: Page, path: string) => {
    await page.goto(path, { waitUntil: "load" });
    await page.waitForTimeout(800);
    const m = await page.evaluate(
      () =>
        new Promise<{ lcp: number; cls: number; ttfb: number; js: number }>((resolve) => {
          let lcp = 0;
          let cls = 0;
          new PerformanceObserver((l) => l.getEntries().forEach((e) => (lcp = e.startTime))).observe({ type: "largest-contentful-paint", buffered: true });
          new PerformanceObserver((l) =>
            l.getEntries().forEach((e) => {
              const ls = e as PerformanceEntry & { value: number; hadRecentInput: boolean };
              if (!ls.hadRecentInput) cls += ls.value;
            }),
          ).observe({ type: "layout-shift", buffered: true });
          const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
          const js = (performance.getEntriesByType("resource") as PerformanceResourceTiming[])
            .filter((r) => r.name.endsWith(".js"))
            .reduce((s, r) => s + (r.encodedBodySize || 0), 0);
          setTimeout(() => resolve({ lcp, cls, ttfb: nav.responseStart, js }), 300);
        }),
    );
    results.push(`${path}: LCP ${Math.round(m.lcp)} ms, CLS ${m.cls.toFixed(3)}, TTFB ${Math.round(m.ttfb)} ms, JS ${Math.round(m.js / 1024)} KB (suspausta)`);
    expect(m.cls, `${path} CLS`).toBeLessThan(0.1);
    expect(m.lcp, `${path} LCP`).toBeLessThan(2500);
  };
  const anon = await browser.newContext();
  await measure(await anon.newPage(), "/login");
  await anon.close();
  const t = await newSession(browser, "ona");
  for (const p of ["/app/dashboard", "/app/requests", "/app/requests/new"]) await measure(t.page, p);
  await t.context.close();
  const a = await newSession(browser, "admin");
  for (const p of ["/admin/dashboard", "/admin/requests?status=all", "/admin/calendar"]) await measure(a.page, p);
  await a.context.close();
  console.log(results.join("\n"));
});

test("saugumo antraštės ir atvirasis nukreipimas", async ({ request }) => {
  const res = await request.get("/login");
  const h = res.headers();
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  // /auth/confirm su suklastotu next ir be galiojančio žetono – tik į prisijungimą
  const r = await request.get("/auth/confirm?token_hash=x&type=recovery&next=/%09/evil.example", { maxRedirects: 0 });
  expect(r.status()).toBe(307);
  expect(new URL(r.headers()["location"], "http://localhost").host).not.toBe("evil.example");
});

test("BDAR: administratorius ištrina mokytojo paskyrą su užklausomis ir failais", async ({ browser }) => {
  const email = `trinti-${randomUUID().slice(0, 6)}@pagalba.test`;
  const { data: u, error } = await service.auth.admin.createUser({ email, password: "Testas12345", email_confirm: true, user_metadata: { full_name: "Trinamas Mokytojas" }, app_metadata: { initial_status: "active" } });
  if (error) throw error;
  const uid = u.user.id;
  const teacher = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  await teacher.auth.signInWithPassword({ email, password: "Testas12345" });
  const { data: req } = await teacher.from("requests").insert({ user_id: uid, title: "Trinama užklausa", category: "other" }).select("id").single();
  const attached = `${uid}/${randomUUID()}/daina.mp3`;
  const loose = `${uid}/${randomUUID()}/neprisegtas.mp3`;
  for (const path of [attached, loose]) {
    const up = await teacher.storage.from("request-files").upload(path, new Blob([new Uint8Array(32)], { type: "audio/mpeg" }), { contentType: "audio/mpeg" });
    expect(up.error).toBeNull();
  }
  const rf = await teacher.from("request_files").insert({ request_id: req!.id, uploaded_by: uid, file_name: "daina.mp3", storage_path: attached, file_category: "original" });
  expect(rf.error).toBeNull();

  const { context, page } = await newSession(browser, "admin");
  await page.goto(`/admin/teachers/${uid}`);
  await page.getByRole("button", { name: "Ištrinti paskyrą ir duomenis" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Ištrinti visam laikui" }).click();
  await expect(dialog.getByText("Įvestas el. pašto adresas nesutampa.")).toBeVisible();
  await dialog.getByLabel(/Patvirtinimui įveskite/).fill(email);
  await dialog.getByRole("button", { name: "Ištrinti visam laikui" }).click();
  await expect(page).toHaveURL(/\/admin\/teachers$/);
  await context.close();

  const { data: authUser } = await service.auth.admin.getUserById(uid);
  expect(authUser.user).toBeNull();
  const { count } = await service.from("requests").select("id", { count: "exact", head: true }).eq("user_id", uid);
  expect(count).toBe(0);
  const { data: left } = await service.storage.from("request-files").list(uid);
  expect(left ?? []).toHaveLength(0);
});
