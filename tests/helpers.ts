import type { Page } from "@playwright/test";
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";

export const SHOTS = "docs/audit-01";

export type Lang = "ar" | "en";

export const VIEWPORTS = [
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "laptop-1440", width: 1440, height: 900 },
  { name: "desktop-1920", width: 1920, height: 1080 },
] as const;

/** Console + network problems collected for one page, for the audit write-up. */
export type Diagnostics = {
  console: string[];
  pageErrors: string[];
  requestFailures: string[];
  badResponses: string[];
};

export function watch(page: Page): Diagnostics {
  const d: Diagnostics = { console: [], pageErrors: [], requestFailures: [], badResponses: [] };

  page.on("console", (msg) => {
    const type = msg.type();
    if (type !== "error" && type !== "warning") return;
    d.console.push(`[${type}] ${msg.text()}`);
  });
  page.on("pageerror", (err) => d.pageErrors.push(String(err)));
  page.on("requestfailed", (req) => {
    const failure = req.failure()?.errorText ?? "unknown";
    // Chromium aborts in-flight requests on navigation; not a real defect.
    if (failure.includes("ERR_ABORTED")) return;
    d.requestFailures.push(`${req.method()} ${req.url()} — ${failure}`);
  });
  page.on("response", (res) => {
    if (res.status() >= 400) d.badResponses.push(`${res.status()} ${res.url()}`);
  });

  return d;
}

/** Seed the language before any script runs, so there is no toggle flash. */
export async function seedLang(page: Page, lang: Lang) {
  await page.addInitScript((l) => {
    try {
      window.localStorage.setItem("mab-lang", l);
    } catch {
      /* ignore */
    }
  }, lang);
}

/** Make every WebGL context request fail, the way a blocked/absent GPU would. */
export async function disableWebGL(page: Page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, id: string, ...rest: unknown[]) {
      if (typeof id === "string" && id.includes("webgl")) return null;
      // passthrough for 2d and friends
      return original.call(this, id as "2d", ...(rest as [unknown]));
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
}

/** The preloader curtain is the fixed z-[140] layer; it unmounts when done. */
export const PRELOADER = '[class*="z-[140]"]';

export async function waitForStage(page: Page) {
  await page.waitForSelector(PRELOADER, { state: "detached", timeout: 30_000 });
  // The curtain runs 1.15s and the last hero fade starts at +1.3s and lasts
  // 1.1s, so anything under ~2.5s catches the page mid-entrance.
  await page.waitForTimeout(2_800);
}

/** Freeze the things that make a screenshot differ run to run. */
export async function settle(page: Page) {
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation-play-state: paused !important;
        transition-duration: 0s !important;
      }
      .grain { display: none !important; }
    `,
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
}

/**
 * Jump straight to an element. `scrollIntoViewIfNeeded` fights Lenis, which
 * animates the scroll back and makes the wait unbounded.
 */
export async function scrollTo(page: Page, selector: string) {
  const found = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return false;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, Math.max(0, top - 40));
    return true;
  }, selector);
  if (found) await page.waitForTimeout(1_400);
  return found;
}

/**
 * Captures to WebP rather than PNG.
 *
 * The matrix is ~80 full-page shots of a 10,000px document, and as PNG it was
 * 41 MB in the tree — every audit run rewrote all of it, and pushing the repo
 * started taking several attempts. WebP at 82 is a tenth of the size and still
 * shows everything these are read for: layout, spacing, contrast, type.
 */
export async function shoot(page: Page, name: string, opts: { fullPage?: boolean } = {}) {
  const path = join(SHOTS, `${name}.webp`);
  await mkdir(dirname(path), { recursive: true });
  const png = await page.screenshot({ fullPage: opts.fullPage ?? true, animations: "disabled" });
  await sharp(png).webp({ quality: 82 }).toFile(path);
  return path;
}

/** Objective layout facts worth more than eyeballing a screenshot. */
export async function layoutFacts(page: Page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const overflowing: { tag: string; cls: string; right: number; left: number }[] = [];
    const vw = doc.clientWidth;
    for (const el of Array.from(document.body.querySelectorAll<HTMLElement>("*"))) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const style = getComputedStyle(el);
      if (style.position === "fixed") continue;
      if (r.right > vw + 1 || r.left < -1) {
        overflowing.push({
          tag: el.tagName.toLowerCase(),
          cls: (el.className || "").toString().slice(0, 110),
          right: Math.round(r.right),
          left: Math.round(r.left),
        });
      }
    }
    return {
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      scrollHeight: doc.scrollHeight,
      horizontalOverflow: doc.scrollWidth > doc.clientWidth,
      // only the worst offenders — the list is long and mostly nested children
      overflowing: overflowing.slice(0, 12),
      dir: doc.dir,
      lang: doc.lang,
    };
  });
}

const report: Record<string, unknown> = {};
const REPORT_PATH = join(SHOTS, "findings.json");

/**
 * Written eagerly rather than in an afterAll hook: describe-scoped hooks only
 * fire for their own block, so a single flush would silently drop everything
 * recorded by the later describes.
 */
export function record(key: string, value: unknown) {
  report[key] = value;
  mkdirSync(dirname(REPORT_PATH), { recursive: true });
  writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), "utf8");
}
