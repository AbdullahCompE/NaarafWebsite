import { useEffect } from 'react';
import { pageFor, absoluteUrl } from '../seo';

// Updates the page's <head> tags (written into each HTML file at build time by
// scripts/prerender.mjs) when the visitor navigates within the app, so the tab
// title, canonical URL and share previews always match the current page.
const setAttr = (selector, attr, value) => {
  const el = document.head.querySelector(selector);
  if (el) el.setAttribute(attr, value);
};

export function useRouteMeta(path) {
  useEffect(() => {
    const page = pageFor(path);
    const url = absoluteUrl(path);
    document.title = page.title;
    setAttr('meta[name="description"]', 'content', page.description);
    setAttr('link[rel="canonical"]', 'href', url);
    setAttr('meta[property="og:title"]', 'content', page.title);
    setAttr('meta[property="og:description"]', 'content', page.description);
    setAttr('meta[property="og:url"]', 'content', url);
    setAttr('meta[name="twitter:title"]', 'content', page.title);
    setAttr('meta[name="twitter:description"]', 'content', page.description);
  }, [path]);
}
