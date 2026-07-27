/**
 * Turns every source photograph into AVIF + WebP at four widths, plus a tiny
 * blurred base64 placeholder, and writes lib/image-manifest.json.
 *
 *   npm run images
 *
 * Replacing the photography is a folder drop plus one run of this: put new
 * files in public/images/ under the same names and the manifest, the srcsets
 * and the intrinsic sizes all follow.
 */
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import sharp from "sharp";

const SOURCE_DIR = "public/images";
const OUT_DIR = "public/images/generated";
const MANIFEST = "lib/image-manifest.json";
const WIDTHS = [480, 960, 1440, 1920];

/** The favicon is referenced by the browser directly and must stay a PNG. */
const SKIP = new Set(["favicon.png"]);

const isSource = (f) => [".jpg", ".jpeg", ".png"].includes(extname(f).toLowerCase());

async function main() {
  await mkdir(OUT_DIR, { recursive: true });

  const files = (await readdir(SOURCE_DIR))
    .filter(isSource)
    .filter((f) => !SKIP.has(f))
    .sort();

  const manifest = {};

  for (const file of files) {
    const name = basename(file, extname(file));
    const input = join(SOURCE_DIR, file);
    const image = sharp(input);
    const { width, height } = await image.metadata();
    if (!width || !height) {
      console.warn(`skipping ${file}: no intrinsic size`);
      continue;
    }

    // never upscale — a 900px source gets a 480 and a 900, not a fake 1920
    const widths = WIDTHS.filter((w) => w <= width);
    if (!widths.includes(width)) widths.push(width);

    const hasAlpha = Boolean((await image.stats()).isOpaque === false);

    for (const w of widths) {
      const resized = sharp(input).resize({ width: w, withoutEnlargement: true });
      await resized
        .clone()
        .avif({ quality: hasAlpha ? 70 : 55, effort: 6 })
        .toFile(join(OUT_DIR, `${name}-${w}.avif`));
      await resized
        .clone()
        .webp({ quality: hasAlpha ? 85 : 72, alphaQuality: 100 })
        .toFile(join(OUT_DIR, `${name}-${w}.webp`));
    }

    // 16px wide blur, inlined as a data URI so the box is never empty
    const blur = await sharp(input)
      .resize({ width: 16 })
      .blur(1.4)
      .webp({ quality: 30 })
      .toBuffer();

    manifest[name] = {
      width,
      height,
      widths,
      fallback: `/images/${file}`,
      blur: `data:image/webp;base64,${blur.toString("base64")}`,
    };

    console.log(`${file.padEnd(24)} ${width}x${height}  →  ${widths.join(", ")}`);
  }

  await writeFile(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  console.log(`\nwrote ${MANIFEST} (${Object.keys(manifest).length} images)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
