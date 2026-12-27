// Runs after `vite build` (see the "build" script in package.json).
//
// For every page in src/seo.js it renders the app to HTML and writes:
//   dist/index.html          /
//   dist/past-projects.html  /past-projects   (GitHub Pages serves foo.html at /foo)
//   dist/upcoming.html       /upcoming
//   dist/about.html          /about
// each with that page's own <title>, description, canonical and preview tags.
// Also writes dist/404.html (any other URL — boots the app, not indexed) and
// dist/sitemap.xml.

import { readFile, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PAGES, headTags, absoluteUrl, SITE } from '../src/seo.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SSR_DIR = path.join(ROOT, 'dist-ssr');

const template = await readFile(path.join(DIST, 'index.html'), 'utf8');
const SEO_BLOCK = /<!-- seo:start -->[\s\S]*?<!-- seo:end -->/;
const ROOT_DIV = '<div id="root"></div>';
if (!SEO_BLOCK.test(template) || !template.includes(ROOT_DIV)) {
  throw new Error('dist/index.html is missing the SEO markers or the empty #root div.');
}

const { render } = await import(pathToFileURL(path.join(SSR_DIR, 'entry-server.js')).href);

for (const route of Object.keys(PAGES)) {
  const appHtml = await render(route);
  const html = template
    .replace(SEO_BLOCK, headTags(route))
    .replace(ROOT_DIV, `<div id="root">${appHtml}</div>`);
  const file = route === '/' ? 'index.html' : `${route.slice(1)}.html`;
  await writeFile(path.join(DIST, file), html);
  console.log(`prerendered ${route.padEnd(15)} → dist/${file} (${(html.length / 1024).toFixed(0)} KB)`);
}

// 404: same app shell (it routes the visitor client-side), but tell search
// engines not to index whatever URL it was served for.
const notFound = template.replace(
  SEO_BLOCK,
  `<title>Page not found | ${SITE.name}</title>\n    <meta name="robots" content="noindex" />`,
);
await writeFile(path.join(DIST, '404.html'), notFound);
console.log('wrote dist/404.html');

const today = new Date().toISOString().slice(0, 10);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.keys(PAGES)
  .map((route) => `  <url>\n    <loc>${absoluteUrl(route)}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`)
  .join('\n')}
</urlset>
`;
await writeFile(path.join(DIST, 'sitemap.xml'), sitemap);
console.log('wrote dist/sitemap.xml');

// The SSR bundle was only needed for this step.
await rm(SSR_DIR, { recursive: true, force: true });
