import { test, expect } from "@playwright/test";
import {
  VIEWPORTS,
  disableWebGL,
  layoutFacts,
  record,
  scrollTo,
  seedLang,
  settle,
  shoot,
  waitForStage,
  watch,
  type Lang,
} from "./helpers";

const LANGS: Lang[] = ["ar", "en"];

/** Scroll anchors for readable per-section crops. */
const SECTIONS: [string, string][] = [
  ["marquee", ".marquee-track"],
  ["story", "#story"],
  ["signature", "#story ~ section"],
  ["menu", "#menu"],
  ["gallery", "#gallery"],
  ["visit", "#visit"],
  ["footer", "footer"],
];

test.describe("P0.1 — screenshot matrix", () => {
  for (const vp of VIEWPORTS) {
    for (const lang of LANGS) {
      test(`full page — ${vp.name} ${lang}`, async ({ page }) => {
        const diag = watch(page);
        await seedLang(page, lang);
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto("/");
        await waitForStage(page);
        await settle(page);

        const facts = await layoutFacts(page);
        record(`layout.${vp.name}.${lang}`, facts);
        record(`diagnostics.${vp.name}.${lang}`, diag);

        await shoot(page, `${vp.name}/${lang}-full`);
        await shoot(page, `${vp.name}/${lang}-hero`, { fullPage: false });

        // Section crops: a 10,000px full-page PNG is unreadable when reviewed.
        // Only the two breakpoints that get design-reviewed, to keep runtime sane.
        if (vp.name === "mobile-390" || vp.name === "laptop-1440") {
          for (const [name, selector] of SECTIONS) {
            const found = await scrollTo(page, selector);
            if (!found) continue;
            await shoot(page, `${vp.name}/${lang}-section-${name}`, { fullPage: false });
          }
        }

        expect(facts.lang).toBe(lang);
        expect(facts.dir).toBe(lang === "ar" ? "rtl" : "ltr");
      });
    }
  }
});

test.describe("P0.1 — preloader", () => {
  for (const lang of LANGS) {
    test(`preloader sequence — ${lang}`, async ({ page }) => {
      await seedLang(page, lang);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/", { waitUntil: "commit" });

      for (const ms of [300, 900, 1500, 1700, 1900, 2200, 2600]) {
        await page.waitForTimeout(ms === 300 ? 300 : 200);
        await shoot(page, `preloader/${lang}-t${ms}`, { fullPage: false });
      }

      await waitForStage(page);
      await shoot(page, `preloader/${lang}-after`, { fullPage: false });
    });
  }

  test("preloader still finishes when a critical image 404s", async ({ page }) => {
    await page.route("**/images/interior-hall.jpg", (r) => r.abort());
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await waitForStage(page);
    await shoot(page, "preloader/blocked-image-after", { fullPage: false });
  });
});

test.describe("P0.1 — interactive states", () => {
  test("mobile menu open", async ({ page }) => {
    const diag = watch(page);
    for (const lang of LANGS) {
      await seedLang(page, lang);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto("/");
      await waitForStage(page);
      await settle(page);

      await page
        .getByRole("button", { name: lang === "ar" ? "القائمة" : "Menu", exact: true })
        .click();
      await page.waitForTimeout(1_000);
      await shoot(page, `states/mobile-menu-${lang}`, { fullPage: false });

      record(`focus.mobileMenu.${lang}`, await page.evaluate(() => document.activeElement?.tagName));
    }
    record("diagnostics.mobileMenu", diag);
  });

  test("lightbox open", async ({ page }) => {
    const diag = watch(page);
    await seedLang(page, "ar");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await waitForStage(page);
    await settle(page);

    await page.locator("#gallery li button").first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await shoot(page, "states/gallery-grid-ar", { fullPage: false });

    await page.locator("#gallery li button").first().click();
    await page.waitForTimeout(1_000);
    await shoot(page, "states/lightbox-ar", { fullPage: false });

    record("focus.lightbox", await page.evaluate(() => document.activeElement?.tagName));

    await page.keyboard.press("Escape");
    await page.waitForTimeout(600);
    record("focus.afterLightboxClose", await page.evaluate(() => document.activeElement?.tagName));
    record("diagnostics.lightbox", diag);
  });

  test("every menu category", async ({ page }) => {
    const diag = watch(page);
    await seedLang(page, "ar");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await waitForStage(page);
    await settle(page);

    const tabs = page.locator("#menu [role='tab']");
    const count = await tabs.count();
    record("menu.categoryCount", count);

    for (let i = 0; i < count; i += 1) {
      await tabs.nth(i).click();
      await page.waitForTimeout(700);
      await shoot(page, `states/menu-cat-${String(i + 1).padStart(2, "0")}`, { fullPage: false });
    }
    // and one full-length capture of the longest category
    await shoot(page, "states/menu-full-ar");
    record("diagnostics.menu", diag);
  });
});

test.describe("P1.4 — trust and completeness", () => {
  test("printing gives the whole menu, not the open tab", async ({ page }) => {
    await seedLang(page, "ar");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await waitForStage(page);
    await page.emulateMedia({ media: "print" });
    await settle(page);

    // the atmosphere is gone
    await expect(page.locator("header")).toBeHidden();
    await expect(page.locator("#gallery")).toBeHidden();
    await expect(page.locator('[role="tablist"]')).toBeHidden();

    // and every category is on the paper
    const printed = page.locator("#menu .print\\:block");
    await expect(printed).toBeVisible();
    await expect(printed.locator("h3")).toHaveCount(6);

    await shoot(page, "states/print-menu");
    await page.emulateMedia({ media: "screen" });
  });

  test("the 404 offers a way back", async ({ page }) => {
    const response = await page.goto("/404.html");
    expect(response?.ok()).toBe(true);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.getByRole("link", { name: /الرئيسية|home page/i })).toBeVisible();
    await shoot(page, "states/not-found");
  });
});

test.describe("P0.1 — degraded environments", () => {
  for (const lang of LANGS) {
    test(`prefers-reduced-motion — ${lang}`, async ({ page }) => {
      const diag = watch(page);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await seedLang(page, lang);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/");
      await page.waitForTimeout(2_000);
      await settle(page);
      await shoot(page, `degraded/reduced-motion-${lang}`);
      record(`diagnostics.reducedMotion.${lang}`, diag);
    });
  }

  test("WebGL unavailable", async ({ page }) => {
    const diag = watch(page);
    await disableWebGL(page);
    await seedLang(page, "ar");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await waitForStage(page);
    await settle(page);
    await shoot(page, "degraded/no-webgl-ar", { fullPage: false });
    await shoot(page, "degraded/no-webgl-ar-full");
    record("diagnostics.noWebGL", diag);
  });
});
