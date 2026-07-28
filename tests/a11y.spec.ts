import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { record, seedLang, settle, waitForStage, type Lang } from "./helpers";

const LANGS: Lang[] = ["ar", "en"];

async function audit(page: Page, name: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    // The 3D canvas is aria-hidden decoration; axe cannot reason about WebGL.
    .exclude("canvas")
    // The oversized ghost wordmarks are `aria-hidden` ornament at ~2% opacity —
    // WCAG 1.4.3 exempts text that is "pure decoration", and raising them to
    // 3:1 would turn a watermark into a headline.
    .exclude("[data-decorative]")
    .analyze();

  const violations = results.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.slice(0, 4).map((n) => ({ target: n.target, summary: n.failureSummary })),
  }));

  record(`axe.${name}`, violations);
  expect(violations, `axe violations in "${name}":\n${JSON.stringify(violations, null, 2)}`).toEqual(
    [],
  );
}

test.describe("P0.4 — accessibility", () => {
  for (const lang of LANGS) {
    test(`page at rest — ${lang}`, async ({ page }) => {
      await seedLang(page, lang);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/");
      await waitForStage(page);
      await settle(page);
      await audit(page, `rest.${lang}`);
    });
  }

  test("mobile menu open", async ({ page }) => {
    await seedLang(page, "ar");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await waitForStage(page);
    await page.getByRole("button", { name: "القائمة", exact: true }).click();
    await page.waitForTimeout(1_000);
    await settle(page);
    await audit(page, "mobileMenu");
  });

  test("lightbox open", async ({ page }) => {
    await seedLang(page, "en");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await waitForStage(page);
    await page.locator("#gallery li button").first().click();
    await page.waitForTimeout(900);
    await settle(page);
    await audit(page, "lightbox");
  });

  test("skip link is the first tab stop and moves focus to main", async ({ page }) => {
    await seedLang(page, "en");
    await page.goto("/");
    await waitForStage(page);

    await page.keyboard.press("Tab");
    const skip = page.locator("a[href='#main']");
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();

    await page.keyboard.press("Enter");
    await expect(page.locator("main#main")).toBeFocused();
  });

  test("mobile menu traps focus and restores it on close", async ({ page }) => {
    await seedLang(page, "en");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await waitForStage(page);

    /* Exact, because the name option is a case-insensitive *substring* match by
       default and the dialog's own "Close menu" button also contains it. While
       the panel plays its 0.85s exit the two coexist, so on a slow runner the
       final assertion resolved to two elements and failed in strict mode. */
    const opener = page.getByRole("button", { name: "Menu", exact: true });
    await opener.focus();
    await opener.press("Enter");
    await page.waitForTimeout(900);

    await expect(page.getByRole("dialog", { name: "Main menu" })).toBeVisible();

    // tab all the way round; focus must never leave the dialog
    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press("Tab");
      const inside = await page.evaluate(() =>
        Boolean(document.getElementById("mobile-menu")?.contains(document.activeElement)),
      );
      expect(inside, `focus escaped the mobile menu after ${i + 1} tabs`).toBe(true);
    }

    await page.keyboard.press("Escape");
    await page.waitForTimeout(900);
    await expect(opener).toBeFocused();
  });

  test("lightbox restores focus to the tile that opened it", async ({ page }) => {
    await seedLang(page, "en");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await waitForStage(page);

    const tile = page.locator("#gallery li button").first();
    await tile.scrollIntoViewIfNeeded();
    await tile.focus();
    await tile.press("Enter");
    await page.waitForTimeout(900);
    await expect(page.getByRole("dialog", { name: "Image gallery" })).toBeVisible();

    await page.keyboard.press("Escape");
    await page.waitForTimeout(600);
    await expect(tile).toBeFocused();
  });

  test("menu tabs are a keyboard-operable tablist", async ({ page }) => {
    await seedLang(page, "en");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await waitForStage(page);

    const tabs = page.getByRole("tab");
    await expect(tabs).toHaveCount(6);
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true");

    await tabs.first().focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(1)).toBeFocused();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");

    await page.keyboard.press("End");
    await expect(tabs.nth(5)).toHaveAttribute("aria-selected", "true");

    await page.keyboard.press("Home");
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
  });

  test("booking composer traps focus, composes, and restores", async ({ page }) => {
    await seedLang(page, "en");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await waitForStage(page);

    const opener = page.getByRole("button", { name: "Reserve a table" });
    await opener.focus();
    await opener.press("Enter");
    await page.waitForTimeout(700);

    const dialog = page.getByRole("dialog", { name: "Book your table" });
    await expect(dialog).toBeVisible();
    await settle(page);
    await audit(page, "reserve");

    // party size of six, and the message must carry it in Arabic digits
    await dialog.getByLabel("Party size").selectOption("6");
    const send = dialog.getByRole("link", { name: "Send on WhatsApp" });
    const href = decodeURIComponent((await send.getAttribute("href")) ?? "");
    expect(href).toContain("wa.me/963993315546");
    expect(href).toContain("عدد الأشخاص: ٦");

    for (let i = 0; i < 10; i += 1) {
      await page.keyboard.press("Tab");
      const inside = await page.evaluate(() =>
        Boolean(document.querySelector("[role=dialog]")?.contains(document.activeElement)),
      );
      expect(inside, `focus escaped the composer after ${i + 1} tabs`).toBe(true);
    }

    await page.keyboard.press("Escape");
    await page.waitForTimeout(700);
    await expect(opener).toBeFocused();
  });

  test("language change is announced", async ({ page }) => {
    await seedLang(page, "ar");
    await page.goto("/");
    await waitForStage(page);

    const live = page.locator("[aria-live='polite']");
    await expect(live).toHaveText("");

    // WCAG 2.5.3 puts the visible glyph first, so match on the descriptive tail.
    await page.getByRole("button", { name: /التبديل إلى الإنجليزية/ }).click();
    await expect(live).toHaveText("Page language changed to English");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  });
});
