/**
 * Icons and the social card, generated from public/images/logo.png.
 *
 * A static export cannot run next/og at request time, so the OG image has to
 * exist as a file. Everything here is deterministic — rerun it after the logo
 * changes and commit what it writes:
 *
 *   npm run brand
 */
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const LOGO = join(ROOT, "public/images/logo.png");
const ICONS = join(ROOT, "public/icons");

const INK = { r: 7, g: 8, b: 11, alpha: 1 };

/** Logo centred on the brand ink, at `inset` of the canvas width. */
async function plate(size, inset, out, { width = size, height = size } = {}) {
  const logo = await sharp(LOGO)
    .resize({
      width: Math.round(width * inset),
      height: Math.round(height * inset),
      fit: "inside",
      withoutEnlargement: false,
    })
    .toBuffer();

  await sharp({
    create: { width, height, channels: 4, background: INK },
  })
    .composite([{ input: logo, gravity: "centre" }])
    .png()
    .toFile(out);

  console.log(`  ${out.slice(ROOT.length + 1)}  ${width}×${height}`);
}

await mkdir(ICONS, { recursive: true });

console.log("icons");
await plate(192, 0.74, join(ICONS, "icon-192.png"));
await plate(512, 0.74, join(ICONS, "icon-512.png"));
// Maskable icons get cropped to a circle on Android, so the mark has to sit
// inside the 80% safe zone or the tail comes off.
await plate(512, 0.56, join(ICONS, "maskable-512.png"));
await plate(180, 0.72, join(ICONS, "apple-touch-icon.png"));

console.log("social card");
await plate(0, 0.46, join(ROOT, "public/og.png"), { width: 1200, height: 630 });
