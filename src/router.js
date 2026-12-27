import { useEffect, useState, useCallback } from 'react';

// Path-based routing (/about, /past-projects, …) using the History API.
//
// Real paths (instead of the old /#/about hash URLs) let search engines index
// every page separately. At build time each page is pre-rendered to its own
// HTML file (dist/about.html, …) which GitHub Pages serves at /about, so deep
// links and refreshes work without a server. Unknown paths get dist/404.html,
// which boots the same app.

export const ROUTES = {
  home: '/',
  upcoming: '/upcoming',
  pastProjects: '/past-projects',
  about: '/about',
  contact: '/contact',
};

// "/about/", "/about.html", "/index.html" → "/about", "/about", "/"
export const normalizePath = (p) => {
  let path = (p || '/').replace(/\/index\.html$/, '/').replace(/\.html$/, '');
  if (path.length > 1) path = path.replace(/\/+$/, '');
  return path || '/';
};

// During pre-rendering (Node) there's no window — the build sets the path.
let serverPath = '/';
export const setServerPath = (p) => {
  serverPath = normalizePath(p);
};

const getPath = () =>
  typeof window === 'undefined' ? serverPath : normalizePath(window.location.pathname);

// Every useRoute() instance (App + TransitionProvider) subscribes here so a
// navigation updates them all in the same render.
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

let contactRequested = false; // set once at page load

if (typeof window !== 'undefined') {
  // Old hash links (naaraf.com/#/about) keep working: rewrite to /about.
  if (window.location.hash.startsWith('#/')) {
    window.history.replaceState(null, '', normalizePath(window.location.hash.slice(1)));
  }
  // /contact isn't a page — it opens the contact overlay on top of Home.
  if (getPath() === ROUTES.contact) {
    contactRequested = true;
    window.history.replaceState(null, '', ROUTES.home);
  }
  // Browser back/forward.
  window.addEventListener('popstate', notify);
}

// True if the visitor arrived via /contact (read by App on first render).
export const arrivedViaContact = () => contactRequested;

export function useRoute() {
  const [path, setPath] = useState(getPath);

  useEffect(() => {
    const onChange = () => setPath(getPath());
    listeners.add(onChange);
    // Catch any change that happened between render and subscribe.
    onChange();
    return () => listeners.delete(onChange);
  }, []);

  const navigate = useCallback((next) => {
    if (next === getPath()) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState(null, '', next);
    window.scrollTo({ top: 0, behavior: 'instant' });
    notify();
  }, []);

  return { path, navigate };
}

// For <a href> click handlers: let ctrl/cmd/shift/middle-clicks open the real
// URL in a new tab instead of navigating in place.
export const isPlainLeftClick = (e) =>
  e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
