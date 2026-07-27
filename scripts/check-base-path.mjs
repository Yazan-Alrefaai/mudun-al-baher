/**
 * Guards the production-only 404 class of bug.
 *
 * On GitHub Pages the site lives under /<repo>/, and Next rewrites next/image
 * and next/link but *not* raw <img src>, <link href> or CSS url(). Anything
 * that skips lib/asset.ts works locally and 404s in production — the nastiest
 * failure mode in this repo, because it never shows up in dev.
 *
 * Build with a base path first, then run this against the export:
 *
 *   GITHUB_PAGES=true GITHUB_REPOSITORY=owner/repo \
 *   NEXT_PUBLIC_BASE_PATH=/repo npm run build
 *   node scripts/check-base-path.mjs --dir out --base /repo
 */
import { readdir, readFile, stat } from "node:fs/promises";
import { join, resolve } from "node:path";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? fallback : process.argv[i + 1];
};

const root = resolve(process.cwd(), arg("dir", "out"));
const base = (arg("base", "") || "").replace(/\/$/, "");

if (!base) {
  console.error("--base is required, e.g. --base /mudun-al-baher");
  process.exit(2);
}

/** Absolute URLs we emit into HTML/CSS that a browser will actually fetch. */
const PATTERNS = [
  /(?:src|href)="(\/[^"]*)"/g,
  /srcSet="([^"]*)"/gi,
  /url\((["']?)(\/[^)"']*)\1\)/g,
];

const IGNORE = [
  /^\/\//, // protocol-relative
  /^\/$/, // root link
];

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else yield full;
  }
}

const offenders = [];
const checked = new Set();

for await (const file of walk(root)) {
  if (!/\.(html|css)$/.test(file)) continue;
  const text = await readFile(file, "utf8");

  for (const pattern of PATTERNS) {
    for (const match of text.matchAll(pattern)) {
      const raw = match[2] ?? match[1];
      for (const candidate of raw.split(",").map((s) => s.trim().split(/\s+/)[0])) {
        if (!candidate.startsWith("/")) continue;
        if (IGNORE.some((re) => re.test(candidate))) continue;
        checked.add(candidate);
        if (!candidate.startsWith(`${base}/`)) {
          offenders.push({ file: file.slice(root.length + 1), url: candidate });
        }
      }
    }
  }
}

// every prefixed URL must also exist on disk, or it is a 404 with a nice prefix
const missing = [];
for (const url of checked) {
  if (!url.startsWith(`${base}/`)) continue;
  const rel = url.slice(base.length).split("?")[0];
  const target = join(root, decodeURIComponent(rel));
  try {
    await stat(target);
  } catch {
    if (!rel.endsWith("/")) missing.push(url);
  }
}

if (offenders.length || missing.length) {
  for (const o of offenders) console.error(`missing base path: ${o.url}   (${o.file})`);
  for (const m of missing) console.error(`prefixed but not on disk: ${m}`);
  console.error(`\n${offenders.length + missing.length} problem(s) across ${checked.size} URLs.`);
  process.exit(1);
}

console.log(`base-path check passed: ${checked.size} absolute URLs, all under ${base}/`);
