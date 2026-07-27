import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

/**
 * On GitHub Pages the site is served from https://<user>.github.io/<repo>/,
 * so it needs a base path. NEXT_PUBLIC_BASE_PATH is the single source of truth —
 * lib/asset.ts reads the same variable, so raw <img src> and Next's own rewriting
 * can never disagree. It falls back to GITHUB_REPOSITORY, which Actions sets
 * automatically. Locally neither is set, so the site stays at /.
 */
const repo = process.env.GITHUB_REPOSITORY?.split("/")[1];
const base = (process.env.NEXT_PUBLIC_BASE_PATH || (repo ? `/${repo}` : "")).replace(/\/$/, "");
const onPages = process.env.GITHUB_PAGES === "true" && Boolean(base);

const nextConfig: NextConfig = {
  // Pin the workspace root. Without it Turbopack walks up looking for a
  // lockfile, finds a stray one in the home directory, and warns on every build.
  turbopack: { root: dirname(fileURLToPath(import.meta.url)) },
  // `npm run build` writes a plain HTML/JS site to ./out
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
  ...(onPages ? { basePath: base, assetPrefix: `${base}/` } : {}),
};

export default nextConfig;
