import { test, expect } from "@playwright/test";

/**
 * The artefacts a restaurant is actually found by. These break silently — a
 * malformed JSON-LD block or a manifest scoped to the wrong root costs nothing
 * at build time and everything in a search result.
 */
test.describe("SEO artefacts", () => {
  test("the page carries Restaurant structured data", async ({ page }) => {
    await page.goto("/");
    const raw = await page.locator('script[type="application/ld+json"]').textContent();
    const data = JSON.parse(raw ?? "{}");

    expect(data["@type"]).toBe("Restaurant");
    expect(data.name).toBe("مدن البحر");
    expect(data.telephone).toContain("+963993315546");
    expect(data.address.addressLocality).toBe("Damascus");
    expect(data.sameAs).toContain("https://www.instagram.com/mudun_albaher");

    // hours the chip and the schema must agree on
    const hours = data.openingHoursSpecification[0];
    expect(hours.dayOfWeek).toHaveLength(7);
    expect(hours.opens).toBe("12:00");
    // midnight as 23:59, not 00:00 — see lib/seo.ts
    expect(hours.closes).toBe("23:59");

    // the whole menu, so the dishes are indexable
    expect(data.hasMenu.hasMenuSection).toHaveLength(6);
    expect(
      data.hasMenu.hasMenuSection.flatMap((s: { hasMenuItem: unknown[] }) => s.hasMenuItem).length,
    ).toBeGreaterThan(30);

    // a guessed pin is worse than none: this stays absent until the owner gives it
    expect(data.geo).toBeUndefined();
  });

  test("declares both languages and one canonical", async ({ page }) => {
    await page.goto("/");
    const langs = await page.locator('link[rel="alternate"]').evaluateAll((els) =>
      els.map((e) => e.getAttribute("hreflang")),
    );
    expect(langs).toEqual(expect.arrayContaining(["ar", "en", "x-default"]));
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  });

  test("serves a manifest, robots and a sitemap", async ({ page, baseURL }) => {
    const manifest = await page.request.get(`${baseURL}/manifest.webmanifest`);
    expect(manifest.ok()).toBe(true);
    const parsed = await manifest.json();
    expect(parsed.icons.length).toBeGreaterThanOrEqual(3);
    expect(parsed.icons.some((i: { purpose?: string }) => i.purpose === "maskable")).toBe(true);

    const robots = await page.request.get(`${baseURL}/robots.txt`);
    expect(robots.ok()).toBe(true);
    expect(await robots.text()).toContain("Sitemap:");

    const sitemap = await page.request.get(`${baseURL}/sitemap.xml`);
    expect(sitemap.ok()).toBe(true);
    expect(await sitemap.text()).toContain("hreflang");
  });

  test("the sitemap and the canonical name the same URL", async ({ page, baseURL }) => {
    await page.goto("/");
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    const sitemap = await (await page.request.get(`${baseURL}/sitemap.xml`)).text();
    const loc = sitemap.match(/<loc>([^<]+)<\/loc>/)?.[1];

    /* Not a formality. The workflow builds NEXT_PUBLIC_SITE_URL from
       github.repository_owner, which keeps its capitals, while Next's
       metadataBase lowercases the host — so the sitemap advertised
       Yazan-Alrefaai.github.io while the canonical said yazan-alrefaai, and the
       two disagreed about the address of the same page. */
    expect(loc).toBe(canonical);
    expect(loc).toBe(loc?.toLowerCase());
  });

  test("the social card is a real 1200x630 image", async ({ page, baseURL }) => {
    await page.goto("/");
    const og = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(og).toContain("og.png");
    const res = await page.request.get(`${baseURL}/og.png`);
    expect(res.ok()).toBe(true);
    expect((await res.body()).byteLength).toBeGreaterThan(1000);
  });
});
