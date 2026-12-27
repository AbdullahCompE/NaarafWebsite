// Build-time renderer used by scripts/prerender.mjs (never shipped to the
// browser). Renders the app for one route to an HTML string so each page's
// text, headings, links and images are in its HTML file for search engines.
//
// The browser still starts the app fresh with createRoot (src/main.jsx), so
// every animation, shutter and transition runs exactly as before — the
// pre-rendered markup sits under the boot splash until React replaces it.
import { prerenderToNodeStream } from 'react-dom/static';
import App from './App';
import { setServerPath } from './router';

const toString = async (stream) => {
  let html = '';
  for await (const chunk of stream) html += chunk;
  return html;
};

export async function render(path) {
  setServerPath(path);
  // prerender (unlike renderToString) waits for the lazy-loaded pages.
  // By default React moves large sections to a hidden block at the end of the
  // HTML plus a script that moves them into place (so the top can paint
  // sooner). An unlimited chunk size keeps every section inline, in reading
  // order — readable even by crawlers that don't run JavaScript.
  const { prelude } = await prerenderToNodeStream(<App />, {
    progressiveChunkSize: Number.MAX_SAFE_INTEGER,
  });
  return toString(prelude);
}
