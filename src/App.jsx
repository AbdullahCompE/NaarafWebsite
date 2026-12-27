import React, { useEffect, useState, useCallback, lazy, Suspense } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import { ROUTES, useRoute, arrivedViaContact } from './router';
import { useRouteMeta } from './lib/useRouteMeta';
import TransitionProvider, { useTransition } from './providers/TransitionProvider';
import IntroProvider from './providers/IntroProvider';

gsap.registerPlugin(ScrollTrigger);

// Home ships in the main bundle (it's the landing page). The other pages and
// the contact overlay are split into their own chunks, then prefetched in the
// background shortly after the first page is up, so navigating still feels
// instant while the first load stays small.
const PAGE_LOADERS = [
  () => import('./pages/Upcoming'),
  () => import('./pages/PastProjects'),
  () => import('./pages/About'),
  () => import('./pages/Contact'),
];
const Upcoming = lazy(PAGE_LOADERS[0]);
const PastProjects = lazy(PAGE_LOADERS[1]);
const About = lazy(PAGE_LOADERS[2]);
const Contact = lazy(PAGE_LOADERS[3]);
// Runs after the intro shutter (max ~3s) has opened.
const PREFETCH_DELAY = 3500;

// v0.6: any component can pop open the contact overlay by dispatching this
// custom event — keeps Contact decoupled from the router and avoids prop drill.
//   window.dispatchEvent(new CustomEvent('open-contact'))

export default function App() {
  return (
    <TransitionProvider>
      <AppShell />
      {/* First-load shutter — plays once on load, then unmounts itself. */}
      <IntroProvider />
    </TransitionProvider>
  );
}

function AppShell() {
  const { path, navigate } = useRoute();
  // Route every navigation through the shutter transition. Plain `navigate`
  // stays as a fallback in case the provider isn't mounted for some reason.
  const { navigateWithTransition } = useTransition() ?? {};
  const go = navigateWithTransition ?? navigate;

  // A direct hit to /contact opens the overlay on top of Home (the router has
  // already rewritten the URL to /).
  const [contactOpen, setContactOpen] = useState(arrivedViaContact);

  // Keep <title>, description, canonical and link-preview tags in sync with
  // the current page (src/seo.js).
  useRouteMeta(path);

  // Refresh ScrollTrigger after route changes / images load
  useEffect(() => {
    const id = setTimeout(() => ScrollTrigger.refresh(), 80);
    return () => clearTimeout(id);
  }, [path]);

  // Warm up the other page chunks once the first page is showing.
  useEffect(() => {
    const id = setTimeout(() => PAGE_LOADERS.forEach((load) => load()), PREFETCH_DELAY);
    return () => clearTimeout(id);
  }, []);

  // Listen for the global "open-contact" event.
  useEffect(() => {
    const onOpen = () => setContactOpen(true);
    window.addEventListener('open-contact', onOpen);
    return () => window.removeEventListener('open-contact', onOpen);
  }, []);

  const handleCloseContact = useCallback(() => setContactOpen(false), []);

  let PageEl;
  switch (path) {
    case ROUTES.upcoming:
      PageEl = <Upcoming navigate={go} />;
      break;
    case ROUTES.pastProjects:
      PageEl = <PastProjects navigate={go} />;
      break;
    case ROUTES.about:
      PageEl = <About navigate={go} />;
      break;
    case ROUTES.home:
    default:
      PageEl = <Home navigate={go} />;
  }

  return (
    <div className="relative w-full min-h-screen bg-deep text-white selection:bg-accent selection:text-deep">
      <Navbar currentPath={path} navigate={go} />
      <main key={path} className="relative">
        {/* The fallback only shows if a page chunk hasn't been prefetched yet;
            it sits under the route shutter, which waits for the page's hero. */}
        <Suspense fallback={<div className="min-h-[100svh]" />}>
          {PageEl}
        </Suspense>
      </main>
      <Footer navigate={go} />
      {contactOpen && (
        <Suspense fallback={null}>
          <Contact onClose={handleCloseContact} />
        </Suspense>
      )}
    </div>
  );
}
