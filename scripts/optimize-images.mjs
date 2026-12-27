// Generates the site's WebP images from the full-resolution originals.
//
//   npm run images            # only regenerates images whose original changed
//   npm run images -- --force # regenerates everything
//
// Input:  design-originals/images/**/*.{png,jpg,jpeg}   (kept in git, NOT deployed)
// Output: public/assets/images/**/<name>-<width>.webp   (deployed)
//         src/data/images.json                          (widths + intrinsic size
//                                                        per image, read by src/lib/img.js)
//
// Each image is exported at every width in WIDTHS that is smaller than the
// original, plus one at the largest allowed width. The browser picks the right
// one per screen via srcset/sizes (see src/lib/img.js).
//
// If an image looks worse than before, add an entry to OVERRIDES below
// (e.g. raise its quality or allow a wider export) and re-run with --force.

import { readdir, mkdir, stat, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = path.join(ROOT, 'design-originals', 'images');
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'images');
const MANIFEST = path.join(ROOT, 'src', 'data', 'images.json');

const WIDTHS = [800, 1600, 2400];
const QUALITY = 80;

// Per-image tweaks, keyed by path without extension (as used in src/lib/img.js).
//   quality:  1–100 WebP quality (default QUALITY)
//   maxWidth: largest export width (default: last entry of WIDTHS)
//   lossless: true to keep every pixel (much bigger files; for graphics/text)
const OVERRIDES = {
  // Heroes are the first thing visitors see — keep more of the fine texture.
  'hero/hero-home': { quality: 88 },
  'hero/hero-about': { quality: 88 },
  'hero/hero-upcoming': { quality: 86 },
  'hero/hero-past-project': { quality: 88 },
  // Map graphic with fine lines and labels — a little extra quality.
  'pages/about/florida-map': { quality: 88 },
};

const force = process.argv.includes('--force');

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else if (/\.(png|jpe?g)$/i.test(entry.name)) out.push(full);
  }
  return out;
}

const mtime = async (p) => (await stat(p).catch(() => null))?.mtimeMs ?? 0;

const files = (await walk(SRC_DIR)).sort();
const manifest = {};
let generated = 0;
let totalIn = 0;
let totalOut = 0;

for (const file of files) {
  const key = path.relative(SRC_DIR, file).replace(/\\/g, '/').replace(/\.[^.]+$/, '');
  const opts = OVERRIDES[key] ?? {};
  const quality = opts.quality ?? QUALITY;
  const maxAllowed = opts.maxWidth ?? WIDTHS[WIDTHS.length - 1];

  const meta = await sharp(file).metadata();
  const maxW = Math.min(meta.width, maxAllowed);
  // Skip ladder steps that would be nearly the same size as the largest export.
  const widths = [...WIDTHS.filter((w) => w < maxW * 0.85), maxW];

  const outBase = path.join(OUT_DIR, key);
  await mkdir(path.dirname(outBase), { recursive: true });
  const srcTime = await mtime(file);
  totalIn += (await stat(file)).size;

  for (const w of widths) {
    const out = `${outBase}-${w}.webp`;
    if (force || (await mtime(out)) < srcTime) {
      await sharp(file)
        .rotate() // respect EXIF orientation
        .resize({ width: w, withoutEnlargement: true })
        .webp({ quality, effort: 6, smartSubsample: true, lossless: !!opts.lossless })
        .toFile(out);
      generated++;
    }
    totalOut += (await stat(out)).size;
  }

  manifest[key] = {
    widths,
    width: maxW,
    height: Math.round((meta.height * maxW) / meta.width),
  };
  console.log(`${key.padEnd(48)} ${widths.join(', ')}`);
}

// Remove stale outputs (images whose original was deleted or renamed).
const expected = new Set(
  Object.entries(manifest).flatMap(([key, { widths }]) =>
    widths.map((w) => path.join(OUT_DIR, `${key}-${w}.webp`)),
  ),
);
async function walkWebp(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walkWebp(full)));
    else if (entry.name.endsWith('.webp')) out.push(full);
  }
  return out;
}
for (const out of await walkWebp(OUT_DIR)) {
  if (!expected.has(out)) {
    await rm(out);
    console.log(`removed stale ${path.relative(ROOT, out)}`);
  }
}

await mkdir(path.dirname(MANIFEST), { recursive: true });
await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');

const mb = (b) => (b / 1024 / 1024).toFixed(1) + ' MB';
console.log(
  `\n${files.length} originals (${mb(totalIn)}) → ${Object.values(manifest).reduce((n, m) => n + m.widths.length, 0)} WebP files (${mb(totalOut)}); ${generated} written this run.`,
);
