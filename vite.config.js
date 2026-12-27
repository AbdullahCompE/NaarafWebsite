import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { headTags, structuredData } from './src/seo.js'

// The site is served from the root of a custom domain (https://naaraf.com),
// so assets resolve from "/". Only change this if the site ever moves back to
// a GitHub project URL like https://<user>.github.io/<repo>/ (then use '/<repo>/').
const BASE = '/'

// Writes the search-engine / link-preview tags (src/seo.js) into index.html.
// The Home page's tags go in here; `npm run build` then pre-renders every page
// (scripts/prerender.mjs) and swaps in that page's own tags.
function seoHead() {
  return {
    name: 'seo-head',
    transformIndexHtml: (html) =>
      html.replace('<!--app-head-->', `${headTags('/')}\n    ${structuredData()}`),
  }
}

// https://vite.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  base: BASE,
  plugins: [react(), seoHead()],
  build: {
    // The pre-render (SSR) build only needs JS, not a second copy of public/.
    copyPublicDir: !isSsrBuild,
  },
  ssr: {
    // GSAP ships ES-module files Node can't load directly; bundle them into
    // the pre-render build instead.
    noExternal: ['gsap'],
  },
}))
