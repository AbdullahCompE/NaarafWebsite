// Generates the icon / logo / link-preview files that search engines and
// social apps look for. Re-run after changing the logo or the Home hero:
//
//   npm run brand-assets
//
// Input:  public/assets/logos/logo-main.svg, design-originals/images/hero/hero-home.jpg
// Output (public/):
//   favicon.svg          browser tab + Google results icon (logo on a navy tile —
//                        the plain white logo would vanish on Google's white page)
//   favicon-96.png       PNG fallback (Google wants a multiple of 48 px)
//   apple-touch-icon.png iOS home-screen icon (180×180)
//   icon-192.png, icon-512.png   web app manifest icons
//   logo.png             512×512 logo referenced by the structured data
//   social-preview.jpg   1200×630 image shown when a link is shared

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = path.join(ROOT, 'public');
const NAVY = '#2d386f'; // tailwind `deep`
const INK = '#0B1029'; // tailwind `ink`

const logoSvg = await readFile(path.join(PUBLIC, 'assets/logos/logo-main.svg'), 'utf8');

// Logo (viewBox 812×1000) centered on a rounded navy square with padding.
const PAD_X = 244;
const PAD_Y = 150;
const SIDE = 1300;
const tileSvg = logoSvg
  .replace(/<svg[^>]*viewBox="0 0 812 1000"[^>]*>/, (tag) =>
    tag
      .replace('viewBox="0 0 812 1000"', `viewBox="${-PAD_X} ${-PAD_Y} ${SIDE} ${SIDE}"`)
      .replace(/width="100%"/, `width="${SIDE}"`)
      .replace(/height="100%"/, `height="${SIDE}"`) +
    `\n    <rect x="${-PAD_X}" y="${-PAD_Y}" width="${SIDE}" height="${SIDE}" rx="260" fill="${NAVY}"/>`,
  );
if (tileSvg === logoSvg) throw new Error('Could not find the logo <svg> tag — has the logo file changed?');

await writeFile(path.join(PUBLIC, 'favicon.svg'), tileSvg);

const png = (size, file) =>
  sharp(Buffer.from(tileSvg), { density: 300 }).resize(size, size).png().toFile(path.join(PUBLIC, file));

await png(96, 'favicon-96.png');
await png(180, 'apple-touch-icon.png');
await png(192, 'icon-192.png');
await png(512, 'icon-512.png');
await png(512, 'logo.png');

// Link preview: Home hero photo, darkened on the left, with the logo.
const W = 1200;
const H = 630;
const photo = await sharp(path.join(ROOT, 'design-originals/images/hero/hero-home.jpg'))
  .resize(W, H, { fit: 'cover', position: 'right' })
  .toBuffer();
const shade = Buffer.from(
  `<svg width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" x2="1">
     <stop offset="0" stop-color="${INK}" stop-opacity="0.85"/>
     <stop offset="0.55" stop-color="${INK}" stop-opacity="0.25"/>
     <stop offset="1" stop-color="${INK}" stop-opacity="0"/>
   </linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/></svg>`,
);
const logo = await sharp(Buffer.from(logoSvg), { density: 300 }).resize({ height: 220 }).png().toBuffer();
await sharp(photo)
  .composite([
    { input: shade, left: 0, top: 0 },
    { input: logo, left: 90, top: Math.round((H - 220) / 2) },
  ])
  .jpeg({ quality: 84, mozjpeg: true })
  .toFile(path.join(PUBLIC, 'social-preview.jpg'));

console.log('Wrote favicon.svg, favicon-96.png, apple-touch-icon.png, icon-192.png, icon-512.png, logo.png, social-preview.jpg');
