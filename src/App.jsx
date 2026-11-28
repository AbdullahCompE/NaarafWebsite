import React, { useEffect, useState, useCallback } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import Upcoming from './pages/Upcoming';
import PastProjects from './pages/PastProjects';
import About from './pages/About';
import Contact from './pages/Contact';
import { ROUTES, useRoute } from './router';
import TransitionProvider, { useTransition } from './providers/TransitionProvider';
import IntroProvider from './providers/IntroProvider';

gsap.registerPlugin(ScrollTrigger);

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

  // Initialize once based on the current URL so a direct hit to /contact opens
  // the overlay without a setState-in-effect.
  const [contactOpen, setContactOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    if (window.location.hash.replace(/^#/, '') === ROUTES.contact) {
      window.location.hash = ROUTES.home;
      return true;
    }
    return false;
  });

  // Refresh ScrollTrigger after route changes / images load
  useEffect(() => {
    const id = setTimeout(() => ScrollTrigger.refresh(), 80);
    return () => clearTimeout(id);
  }, [path]);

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
        {PageEl}
      </main>
      <Footer navigate={go} />
      {contactOpen && <Contact onClose={handleCloseContact} />}
    </div>
  );
}
