# naaraf.com — Loading & Performance Report

_Investigated 2026-12-19. Improvements implemented 2026-12-26 — see "Implementation status" below.
The original findings follow it unchanged._

## Implementation status (2026-12-26)

### Results (measured on the production build, headless Chrome, ~10 Mbps throttled)

| | Before | After |
|---|---|---|
| Image files on disk (`public/`) | 148 MB, PNG/JPG originals | 18 MB, WebP in 3 sizes |
| Home: downloaded before the page reveals | everything (~79 MB) or 10 s timeout | ~0.5 MB (hero + JS + CSS + fonts) |
| Home: total images after scrolling the whole page | ~79 MB | 3.6 MB desktop · 6.4 MB phone (3× retina) |
| Intro shutter lifts after | 10 s (safety timeout) on most connections | ~2 s (≈1 s wait + 1 s animation) |
| Main JS bundle (gzip) | 122 KB, all pages | 116 KB Home + 2–4 KB chunk per other page |

### What changed

| # | Change | Where |
|---|---|---|
| 1 | `base: '/'` (custom domain serves from root) | `vite.config.js` |
| 2 | All photos → WebP at 800/1600/2400 px wide (capped at original width), quality 80; heroes + Florida map at 86–88 | `scripts/optimize-images.mjs`, `public/assets/images/` |
| 3 | Intro shutter waits only for the hero (`fetchpriority="high"`) + fonts, max 3 s | `src/providers/IntroProvider.jsx` |
| 3b | Route shutter reopens once the next page's hero is decoded (max 1.5 s) so it never opens onto a blank hero | `src/providers/TransitionProvider.jsx` |
| 4 | `loading="lazy"` + `decoding="async"` on everything below the fold; heroes eager + `fetchpriority="high"` | all pages |
| 4b | Each page's hero download starts from its pre-rendered HTML, in parallel with the JS (see SEO.md) | `scripts/prerender.mjs` |
| 5 | Responsive `srcset`/`sizes` on every photo | `src/lib/img.js` (`img()`, `SIZES`) |
| 6 | Zoom layers: removed permanent `will-change`; zoom + story images start loading ~1.5 screens before their section so animations never show half-loaded images | `src/pages/Home.jsx`, `useLoadNear()` in `src/lib/img.js` |
| 7 | Desktop-only story images are no longer downloaded on phones (lazy images inside `display:none` never load) | `src/pages/Home.jsx` |
| 8 | Google Fonts trimmed: dropped Plus Jakarta Sans, Inter 300/800, Playfair 800–900 | `index.html`, `tailwind.config.js` |
| 9 | Deleted 8 unused images, 5 unused components, `App.css`, `react.svg` | — |
| 10 | Upcoming / Past Projects / About / Contact split into lazy chunks, prefetched 3.5 s after load | `src/App.jsx` |
| 11 | Cloudflare caching — **not done** (needs a Cloudflare account + DNS change; optional) | — |

Not changed on purpose: the story section still uses 5 slices per image (behaviour kept as-is).
The faint horizontal seams visible between those slices on desktop were already there before
these changes.

### Working with images now

- **Originals** live in `design-originals/images/` (in git, not deployed — Vite only ships `public/`).
- **Add or replace an image:** put the PNG/JPG in `design-originals/images/…`, run `npm run images`,
  then use it with `<img {...img('pages/home/my-photo', SIZES.cover)} loading="lazy" … />`
  (key = path without extension). The script also updates `src/data/images.json`.
- **An image looks worse than before?** Add it to `OVERRIDES` in `scripts/optimize-images.mjs`
  (e.g. `{ quality: 92 }`, or `{ lossless: true }` for graphics), delete its `.webp` files, and run
  `npm run images` again.

## TL;DR

1. **The site is broken on naaraf.com because of one config line, not the images.**
   `vite.config.js` builds the site for `/NaarafWebsite/`, but a custom domain serves it from `/`.
   The JavaScript and CSS 404, React never starts, and visitors see a solid dark navy screen forever.
2. **Once that's fixed, the images are the real performance bottleneck.** The Home page asks for
   **~79 MB of images**, and the intro shutter waits for all of them before revealing the page.
3. The code itself (JS bundle, animations) is a secondary issue — worth tuning, but not the cause.

---

## 1. Why it worked on GitHub but not on naaraf.com

### What happened

| | GitHub URL (before) | naaraf.com (now) |
|---|---|---|
| Site served from | `abdullahcompe.github.io/NaarafWebsite/` | `naaraf.com/` |
| Vite `base` | `/NaarafWebsite/` ✅ matches | `/NaarafWebsite/` ❌ doesn't match |
| JS / CSS requested at | `/NaarafWebsite/assets/…` → found | `/NaarafWebsite/assets/…` → **404** |

On GitHub Pages without a custom domain, a "project site" lives in a subfolder named after the repo,
so `base: '/NaarafWebsite/'` was correct. When `naaraf.com` was set as the custom domain, GitHub
started serving the same files from the **root** of the domain — but every URL baked into the build
still starts with `/NaarafWebsite/`.

### Evidence (checked live against naaraf.com)

| Request | Result |
|---|---|
| `naaraf.com/NaarafWebsite/assets/index-Axx_CGtH.js` (what the page asks for) | **404** |
| `naaraf.com/assets/index-Axx_CGtH.js` (where the file actually is) | 200 (374 KB) |
| `naaraf.com/NaarafWebsite/assets/index-o-NCeqxW.css` | **404** |
| `naaraf.com/NaarafWebsite/assets/images/hero/hero-home.jpg` | **404** |
| `abdullahcompe.github.io/NaarafWebsite/` | 301 redirect → `naaraf.com/` (so the GitHub URL is broken too now) |

DNS is set up correctly (`naaraf.com` → GitHub's 185.199.108–111.153, `www` → alias), and HTTPS works.
The problem is purely the build path.

### Why the screen is dark instead of showing an error

`index.html` paints a full-screen `#boot-splash` cover (z-index 300) before any JS runs. That cover
is only removed by `IntroProvider` once React mounts. Because the JS bundle 404s, React never mounts,
so the cover stays up forever.

### The fix (one line)

```js
// vite.config.js
base: '/',   // was '/NaarafWebsite/' — custom domains serve from the root
```

Also update the outdated comment above it (it still mentions `ABRWebsite`) and the one in
`src/router.js`. Commit and push; the Actions workflow redeploys automatically.

Notes:
- No `public/CNAME` file is needed — this repo deploys via GitHub Actions, and for Actions-based Pages
  the custom domain lives in **Settings → Pages**, not in a CNAME file.
- The hash router (`#/about` etc.) means deep links keep working at the root; no 404.html trick needed.
- Do **not** go back to `/NaarafWebsite/` unless the custom domain is removed.

---

## 2. Image bottleneck (the main performance problem)

`public/` is **148 MB across 40 files**. The photos are camera/render originals: PNGs up to 13 MB and
3840 px wide, served as-is with no resizing, compression, modern format or lazy loading.

### Weight per page (images only)

| Page | Images it loads | Approx. weight |
|---|---|---|
| **Home** | hero + 6 zoom layers + 4 section images + 6 story images | **~79 MB** |
| **Upcoming** | hero-upcoming.png, neighborhood.png, rental-apartment.png | **~28 MB** |
| **Past Projects** | hero + 2 thumbnails (+ 5 detail images when a project opens) | ~7 MB (~19 MB with details) |
| **About** | hero-about.png, banner.jpg, florida-map.png | ~11 MB |
| **Contact overlay** | entrance.jpg | 0.2 MB |

For comparison, a fast photo-heavy page usually stays under **2–3 MB** total. On a typical 4G phone
(~10 Mbps), 79 MB takes about **a minute**.

### Worst offenders

| File | Pixels | Size | Problem |
|---|---|---|---|
| `home/zoom/zoom-4.png` | 3228×1509 | 13.1 MB | photo saved as PNG |
| `home/zoom/zoom-3.png` | 3267×1499 | 12.0 MB | photo saved as PNG |
| `home/zoom/zoom-2.png` | 3266×1536 | 11.9 MB | photo saved as PNG |
| `home/zoom/zoom-5.png` | 3132×1531 | 11.0 MB | photo saved as PNG |
| `upcoming/neighborhood.png` | 3840×2160 | 11.0 MB | PNG, 4K |
| `home/zoom/zoom-1.png` | 3247×1525 | 10.8 MB | photo saved as PNG |
| `hero/hero-upcoming.png` | 2826×1570 | 10.7 MB | photo saved as PNG |
| `upcoming/rental-apartment.png` | 2507×1536 | 7.1 MB | photo saved as PNG |
| `past-projects/project-2/*.png` (3 files) | 3840×2160 | 5.3–6.6 MB each | PNG, 4K |
| `about/florida-map.png`, `zoom-6.png` | 3441×1894 | 5.1 MB each | PNG |
| `hero/hero-about.png` | 3840×2160 | 4.2 MB | PNG, 4K |
| `hero/hero-home.jpg` | 2752×1536 | 2.8 MB | JPG, uncompressed-ish |
| `home/section_*.jpg`, `about/banner.jpg` | 2500×1667 | 1.4–2.8 MB each | JPG, oversized |

**Rule of thumb:** PNG is for logos/graphics with flat colour. For photos, PNG is typically
**10–30× larger** than WebP/AVIF at the same visual quality.

### Unused files (not referenced anywhere in `src/` or `index.html`)

These don't slow the site down, but they bloat the repo and every deploy (~12 MB):

- `hero/hero-past-projects.jpeg`
- `pages/about/exterior.jpg`
- `pages/home/interior-1.jpg` … `interior-4.jpg` (duplicates of `section_2_*` / `banner.jpg`)
- `pages/past-projects/detail-1.png`
- `logos/logo-primary-dark.svg`

---

## 3. Code-level bottlenecks

### 3.1 The intro shutter waits for _every_ image on the page — **high impact**
`src/providers/IntroProvider.jsx` collects `document.images` and waits for all of them to decode
before revealing the page (fallback: 10 s). On Home that's ~79 MB, so first-time visitors stare at the
shutter for the full **10 seconds** on most connections, then the page appears still half-loaded.

**Fix:** wait only for the hero image (above the fold) + fonts, and cut the safety timeout to ~2.5–3 s.

### 3.2 No lazy loading anywhere — **high impact**
None of the 20+ `<img>` tags use `loading="lazy"`, so the browser downloads every image on the page
immediately, including ones several screens down. Below-the-fold images also compete with the hero
for bandwidth.

**Fix:** `loading="lazy" decoding="async"` on everything below the fold; `fetchpriority="high"` on the
hero image (and optionally a `<link rel="preload">` for it).

### 3.3 Six full-resolution layers stacked in the "Heart of Florida" zoom — **high (memory)**
`Home.jsx` renders all 6 zoom images (~3200 px wide each) as stacked absolutely-positioned layers, each
with `will-change: transform`. Every layer becomes its own GPU texture: roughly
3200 × 1500 × 4 bytes ≈ **19 MB of GPU memory per layer, ~115 MB total**, before the story section.
Mobile Safari is known to reload or blank the tab when it runs out of memory.

**Fix:** smaller images (≤1920 px is plenty for a full-bleed layer), only apply `will-change` while the
animation is running, and lazy-load the layers.

### 3.4 Story section duplicates each big image 5× — **medium (memory)**
The desktop story uses `STORY_SLICES = 5`: each of the 3 big images is rendered **5 times** (one per
slice, each with `will-change: clip-path`), so 15 composited copies of 2500 px images. The file
downloads once, but each copy is decoded/composited separately.

**Fix:** with smaller source images this becomes manageable; longer term, consider one image per panel
with a single animated `clip-path`/mask instead of 5 slices.

### 3.5 Desktop and mobile story are both in the DOM — **medium**
The desktop story (`hidden md:block`) and the mobile carousel (`md:hidden`) are both rendered; CSS just
hides one. Images inside hidden elements **still download**, so phones fetch the desktop-only small
images (`section_5_*_2.jpg`) too.

**Fix:** render only the active variant (e.g. a small `useMediaQuery` hook), or at least lazy-load both.

### 3.6 Fonts — **low–medium**
`index.html` loads 4 Google Font families and ~20 weights. **Plus Jakarta Sans** is only a fallback
behind Inter in `tailwind.config.js`, so it's downloaded but never shown. Inter loads 6 weights
(300–800).

**Fix:** drop Plus Jakarta Sans; trim Inter/IBM Plex Mono to the weights actually used.

### 3.7 JavaScript bundle — **low**
One bundle of 374 KB (122 KB gzipped) containing every page. Acceptable, but every page's code ships
on first load.

**Fix (optional):** `React.lazy()` + `Suspense` per page in `App.jsx` to split the bundle by route.
`Features.jsx`, `Philosophy.jsx`, `Protocol.jsx` and `ContactCTA.jsx` aren't imported anywhere — they're
tree-shaken (no runtime cost) but can be deleted for tidiness.

### 3.8 Caching — **low (GitHub Pages limitation)**
GitHub Pages serves everything with `Cache-Control: max-age=600` (10 min), and this can't be changed.
Returning visitors re-validate images every 10 minutes.

**Fix (optional):** put the domain behind Cloudflare (free plan) with a long cache rule for
`/assets/*` — this also adds Brotli compression and a global CDN.

---

## 4. Improvement plan (in priority order)

| # | Change | Effort | Expected impact |
|---|---|---|---|
| 1 | **`base: '/'` in `vite.config.js`** | 1 line | Site works again on naaraf.com |
| 2 | **Convert & resize all photos** → WebP (or AVIF), max 1920–2560 px wide, quality ~75–80 | ~1 hour (scripted) | Home: ~79 MB → **~4–6 MB**; Upcoming: ~28 MB → ~1.5 MB (estimates) |
| 3 | **IntroProvider waits for hero only**, timeout ~3 s | small | Shutter lifts in ~1–2 s instead of 10 s |
| 4 | **`loading="lazy"` + `decoding="async"`** below the fold; `fetchpriority="high"` on heroes | small | Only ~1 MB needed for first paint |
| 5 | **Responsive `srcset`** (e.g. 640 / 1280 / 1920 widths) | medium | Phones download ~¼ of the desktop size |
| 6 | Zoom layers: smaller images, `will-change` only while animating | small | Big drop in GPU memory; fixes mobile jank/crashes |
| 7 | Render only desktop **or** mobile story section | small | Fewer image requests on phones |
| 8 | Trim Google Fonts (drop Plus Jakarta Sans, unused weights) | small | ~100–200 KB less, faster text render |
| 9 | Delete the 8 unused image files | trivial | ~12 MB smaller repo/deploy |
| 10 | Route-level code splitting with `React.lazy` | small | Smaller first JS download |
| 11 | Cloudflare in front of GitHub Pages | medium | Long-term caching + CDN |

### Suggested approach for #2 (image conversion)

Two good options:

- **One-off script with `sharp`** (simplest): a small `scripts/optimize-images.mjs` that reads every
  photo in `public/assets/images`, resizes to max 2560 px (heroes) / 1600 px (content), and writes
  `.webp` at quality ~78. Then update the import paths from `.png`/`.jpg` to `.webp`.
- **`vite-imagetools` plugin** (automatic): keep originals in `src/assets`, and import with query
  params, e.g. `import hero from './hero.jpg?w=640;1280;1920&format=webp&as=srcset'`. Vite then
  generates resized, hashed versions at build time. More setup, but `srcset` comes for free.

Keep the original high-res files somewhere outside the deployed `public/` folder (e.g. a separate
`design-originals/` folder that's git-ignored, or cloud storage).

### Targets to check after the changes

Run Lighthouse (Chrome DevTools → Lighthouse → Mobile) on naaraf.com before and after:

- **Largest Contentful Paint** < 2.5 s
- **Total page weight** (Home) < 5 MB
- **Performance score** 80+
