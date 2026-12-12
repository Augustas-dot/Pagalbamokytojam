import { test, expect, devices } from "@playwright/test";
import { expectNoHorizontalOverflow, newSession } from "./helpers";

/**
 * Pagrindiniai puslapiai telefone, planšetėje ir kompiuteryje:
 * jokio horizontalaus slinkimo, matoma navigacija, ekrano nuotraukos peržiūrai.
 */
const VIEWPORTS = {
  telefonas: devices["iPhone 13"],
  plansete: devices["iPad Mini"],
  kompiuteris: { viewport: { width: 1440, height: 900 } },
} as const;

const SHOTS = process.env.E2E_SCREENSHOTS_DIR;

const TEACHER_PAGES = ["/app/dashboard", "/app/requests", "/app/requests/new", "/app/notifications", "/app/profile"];
const ADMIN_PAGES = ["/admin/dashboard", "/admin/requests", "/admin/calendar", "/admin/calendar?view=week", "/admin/teachers", "/admin/notifications", "/admin/settings"];

for (const [name, device] of Object.entries(VIEWPORTS)) {
  test(`viešieji puslapiai – ${name}`, async ({ browser }) => {
    const context = await browser.newContext({ ...device, locale: "lt-LT", timezoneId: "Europe/Vilnius" });
    const page = await context.newPage();
    for (const path of ["/login", "/forgot-password", "/privacy", "/terms"]) {
      await page.goto(path);
      await expectNoHorizontalOverflow(page);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}${path.replaceAll("/", "_")}.png`, fullPage: true });
    }
    await context.close();
  });

  test(`mokytojo aplinka – ${name}`, async ({ browser }) => {
    const { context, page } = await newSession(browser, "ona", { ...device, locale: "lt-LT", timezoneId: "Europe/Vilnius" });
    for (const path of TEACHER_PAGES) {
      await page.goto(path);
      await expect(page.locator("main h1").first()).toBeVisible();
      await expectNoHorizontalOverflow(page);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}${path.replaceAll("/", "_")}.png`, fullPage: true });
    }
    // Užklausos detalės
    await page.goto("/app/requests?filter=all");
    const first = page.locator('main a[href^="/app/requests/"]').filter({ hasNotText: "Nauja" }).first();
    if (await first.count()) {
      await first.click();
      await expect(page.getByTestId("request-number")).toBeVisible();
      await expectNoHorizontalOverflow(page);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}_app_request_detail.png`, fullPage: true });
    }
    await context.close();
  });

  test(`administratoriaus aplinka – ${name}`, async ({ browser }) => {
    const { context, page } = await newSession(browser, "admin", { ...device, locale: "lt-LT", timezoneId: "Europe/Vilnius" });
    for (const path of ADMIN_PAGES) {
      await page.goto(path);
      await expect(page.locator("main h1").first()).toBeVisible();
      await expectNoHorizontalOverflow(page);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}${path.replace(/[/?=]/g, "_")}.png`, fullPage: true });
    }
    await page.goto("/admin/requests?status=all");
    await page.locator('main a[href^="/admin/requests/"]:visible').first().click();
    await expect(page.getByTestId("request-number")).toBeVisible();
    await expectNoHorizontalOverflow(page);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}_admin_request_detail.png`, fullPage: true });
    await context.close();
  });
}
