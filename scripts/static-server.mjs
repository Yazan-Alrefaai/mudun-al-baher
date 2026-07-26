/**
 * Minimal static server for the exported site in ./out.
 *
 * Playwright needs to test the real artifact, not the dev server: dev adds HMR
 * sockets and React DevTools chatter that would drown out the console audit.
 * Kept dependency-free on purpose.
 *
 *   node scripts/static-server.mjs [--dir out] [--port 4173] [--base /prefix]
 */
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? fallback : process.argv[i + 1];
};

const root = resolve(process.cwd(), arg("dir", "out"));
const port = Number(arg("port", "4173"));
// Serve under a prefix to reproduce the GitHub Pages layout locally.
const base = (arg("base", "") || "").replace(/\/$/, "");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".webmanifest": "application/manifest+json",
};

/** Resolve a URL path to a file inside root, or null if it escapes/misses. */
async function locate(urlPath) {
  let p = decodeURIComponent(urlPath.split("?")[0].split("#")[0]);
  if (base && p.startsWith(base)) p = p.slice(base.length) || "/";
  else if (base && p !== "/") return null; // outside the base path: 404, like Pages

  const safe = normalize(p).replace(/^(\.\.[/\\])+/, "");
  const candidates = [join(root, safe)];
  if (safe.endsWith("/")) candidates.push(join(root, safe, "index.html"));
  else candidates.push(join(root, `${safe}.html`), join(root, safe, "index.html"));

  for (const file of candidates) {
    if (!resolve(file).startsWith(root + sep) && resolve(file) !== root) continue;
    try {
      const s = await stat(file);
      if (s.isFile()) return { file, size: s.size };
    } catch {
      /* try the next candidate */
    }
  }
  return null;
}

createServer(async (req, res) => {
  const hit = await locate(req.url ?? "/");
  if (!hit) {
    const fallback = await locate(`${base}/404.html`);
    res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
    if (fallback) return createReadStream(fallback.file).pipe(res);
    return res.end("404");
  }
  res.writeHead(200, {
    "content-type": TYPES[extname(hit.file)] ?? "application/octet-stream",
    "content-length": hit.size,
    "cache-control": "no-store",
  });
  createReadStream(hit.file).pipe(res);
}).listen(port, () => {
  console.log(`static-server: ${root} → http://localhost:${port}${base || ""}/`);
});
