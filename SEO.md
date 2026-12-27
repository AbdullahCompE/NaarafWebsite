# SEO — naaraf.com

Goal: show up for searches like "naaraf", "naaraf construction", "naaraf llc",
"custom home builder Gainesville".

## What the website now does (done in code)

| | What | Where |
|---|---|---|
| Real page URLs | `/about`, `/past-projects`, `/upcoming` instead of `/#/about`, so Google can index each page. Old `/#/…` links redirect automatically. `/contact` still opens the contact overlay. | `src/router.js` |
| Pre-rendered HTML | `npm run build` writes a full HTML file per page with all text, headings, links and images, so search engines don't need to run JavaScript to read the site. The browser then starts the app exactly as before, with the same intro, shutters and animations. | `src/entry-server.jsx`, `scripts/prerender.mjs` |
| Titles & descriptions | Unique title + description per page, mentioning custom home building/construction, Gainesville and Florida. Updated live when navigating. | `src/seo.js`, `src/lib/useRouteMeta.js` |
| Canonical URLs | Each page declares its one true address (`https://naaraf.com/about`, …). | `src/seo.js` |
| Link previews | Open Graph / Twitter tags + a 1200×630 preview image, so shared links show a photo and title (iMessage, WhatsApp, Facebook, LinkedIn…). | `public/social-preview.jpg` |
| Structured data | Tells Google this is a home-building business (`GeneralContractor`) called Naaraf / Naaraf LLC, also known as Naaraf Construction / Developers / Custom Homes / Homes, based in Gainesville, serving all of Florida. | `structuredData()` in `src/seo.js` |
| `robots.txt` + `sitemap.xml` | Allows crawling and lists every page (sitemap is regenerated on each build). | `public/robots.txt`, `dist/sitemap.xml` |
| Icons | Favicon with a navy background (the white logo was invisible on Google's white results page), Apple touch icon, web manifest. | `public/`, `npm run brand-assets` |
| Headings | The animated headings now read as real words ("A boutique builder", not "Aboutiquebuilder") to search engines and screen readers, with no visual change. | `splitWords` in each page |
| Copy | Footer mentions "custom home construction in Gainesville and across Florida"; copyright uses the legal name, Naaraf LLC. | `src/components/Footer.jsx` |
| 404 | Unknown URLs still load the site, but are marked `noindex`. | `dist/404.html` |

### Editing later

- **Titles / descriptions / business info:** edit `src/seo.js`. That one file drives the HTML, the
  live updates and the structured data.
- **When you have a phone number, a real email, or social profiles:** fill in `email`, `telephone`
  and `sameAs` in `SITE` in `src/seo.js`. Use the *exact same* name/phone everywhere online.
- **New page:** add it to `ROUTES` (`src/router.js`), the switch in `src/App.jsx`, and `PAGES`
  (`src/seo.js`). The build pre-renders it and adds it to the sitemap automatically.
- **New logo:** replace `public/assets/logos/logo-main.svg`, then run `npm run brand-assets`.

## Your checklist (off-site — do these after pushing)

1. **Google Search Console**: https://search.google.com/search-console
   - Add property → **Domain** → `naaraf.com` → add the TXT record it gives you at your domain
     registrar (DNS) → Verify.
   - **Sitemaps** → submit `https://naaraf.com/sitemap.xml`.
   - **URL Inspection** → enter `https://naaraf.com/` → **Request indexing**. Repeat for
     `/about`, `/past-projects`, `/upcoming`.
2. **Google Business Profile**: https://business.google.com. This has the biggest impact for
   "naaraf construction".
   - Name: **Naaraf** (or Naaraf LLC). Category: **Custom home builder** (add *Home builder*,
     *General contractor*).
   - Set it up as a **service-area business**: hide the street address if you don't take
     visitors, and set the service area to Florida / the regions you work in.
   - Website: `https://naaraf.com`. Add photos of finished homes. Ask past clients for reviews.
3. **Bing Webmaster Tools**: https://www.bing.com/webmasters. You can import straight from Search
   Console; it also feeds DuckDuckGo and Yahoo.
4. **Listings / profiles** (each one is a link back + proof you're real). Use the identical
   name, city and phone on all of them: Houzz, Facebook page, Instagram, LinkedIn company page,
   BBB, Angi, Yelp, Nextdoor. Add each profile URL to `sameAs` in `src/seo.js`.
5. **Replace placeholders on the site**: contact email `naaraf@email.com`, the footer's Social and
   Legal links (they point to `#`).

## Checking it worked

- Rich Results Test (structured data): https://search.google.com/test/rich-results → enter `https://naaraf.com`
- Link preview: paste the URL into https://www.opengraph.xyz
- In Search Console, **Pages** shows what's indexed; **Performance** shows the searches you appear for.
- Brand searches ("naaraf construction") usually start working within days to a few weeks of
  indexing + a verified Business Profile; generic searches take months and grow with reviews/links.
