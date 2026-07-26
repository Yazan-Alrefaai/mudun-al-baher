import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

/**
 * On GitHub Pages the site is served from https://<user>.github.io/<repo>/,
 * so it needs a base path. The repo name comes from GITHUB_REPOSITORY, which
 * Actions sets automatically — nothing to hardcode or keep in sync.
 * Locally and on Vercel/Netlify neither variable is set, so the site stays at /.
 */
const repo = process.env.GITHUB_REPOSITORY?.split("/")[1];
const onPages = process.env.GITHUB_PAGES === "true" && Boolean(repo);

const nextConfig: NextConfig = {
  // Pin the workspace root. Without it Turbopack walks up looking for a
  // lockfile, finds a stray one in the home directory, and warns on every build.
  turbopack: { root: dirname(fileURLToPath(import.meta.url)) },
  // `npm run build` writes a plain HTML/JS site to ./out
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
  ...(onPages ? { basePath: `/${repo}`, assetPrefix: `/${repo}/` } : {}),
};

export default nextConfig;
