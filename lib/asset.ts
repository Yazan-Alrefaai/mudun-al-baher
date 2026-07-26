/**
 * Prefixes a public asset path with the deployment base path.
 *
 * On Vercel/Netlify the site sits at the domain root and BASE_PATH is empty.
 * On GitHub Pages it lives under /<repo-name>/, so plain <img src="/images/…">
 * would 404 — Next only rewrites next/image and next/link, not raw tags.
 * The workflow sets NEXT_PUBLIC_BASE_PATH and Next inlines it at build time.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const asset = (path: string) => `${BASE_PATH}${path}`;
