
import { useRef, useEffect, useState } from "react";
import gsap from "gsap";

const ROWS = 4;
const COLS = 16;

// CSS-background heroes aren't in document.images, so preload them by hand.
const HERO_IMAGES = [];

// Never trap the visitor behind the shutter if something fails to load.
const SAFETY_TIMEOUT = 10000;

export default function IntroProvider() {
  const overlayRef = useRef(null);
  const gridRef = useRef(null);
  const blocksRef = useRef([]);
  const hasRun = useRef(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    // Guard against React StrictMode's double-invoke in development.
    if (hasRun.current) return;
    hasRun.current = true;

    // The React intro overlay now covers the screen (same shutter color), so
    // remove the static boot splash from index.html — the hand-off is seamless.
    document.getElementById("boot-splash")?.remove();

    const grid = gridRef.current;
    if (!grid) return;

    // Build the covering grid on top of the solid overlay.
    const blockWidth = window.innerWidth / COLS;
    const blockHeight = window.innerHeight / ROWS;
    blocksRef.current = [];

    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const block = document.createElement("div");
        block.className = "intro-block";
        block.style.cssText = `
          width: ${blockWidth}px;
          height: ${blockHeight}px;
          left: ${col * blockWidth}px;
          top: ${row * blockHeight}px;
          transform-origin: ${row % 2 === 0 ? "left" : "right"} center;
        `;
        grid.appendChild(block);
        blocksRef.current.push(block);
      }
    }
    // Blocks fully cover the screen, matching the solid overlay behind them.
    gsap.set(blocksRef.current, { scaleX: 1 });

    // --- Wait for content to actually be ready ---
    const preloadImage = (src) =>
      new Promise((resolve) => {
        const img = new Image();
        img.onload = img.onerror = () => resolve();
        img.src = src;
      });

    const domImages = Array.from(document.images).map((img) =>
      img.complete ? Promise.resolve() : img.decode().catch(() => {}),
    );
    const heroImages = HERO_IMAGES.map(preloadImage);
    const fonts = document.fonts ? document.fonts.ready : Promise.resolve();

    let revealed = false;
    const reveal = () => {
      if (revealed) return;
      revealed = true;

      // Hand the "cover" job over to the blocks, then drop the solid backdrop
      // so shrinking blocks reveal the page rather than the overlay.
      gsap.set(overlayRef.current, { backgroundColor: "transparent" });

      const tl = gsap.timeline({ onComplete: () => setDone(true) });
      [0, 1, 2, 3].forEach((row) => {
        const blocks = blocksRef.current.slice(row * COLS, row * COLS + COLS);
        tl.to(
          blocks,
          {
            scaleX: 0,
            duration: 0.6,
            ease: "power3.inOut",
            stagger: {
              each: 0.025,
              from: row % 2 === 0 ? "start" : "end",
            },
          },
          "<",
        );
      });
    };

    Promise.all([...domImages, ...heroImages, fonts]).then(reveal);
    const fallback = setTimeout(reveal, SAFETY_TIMEOUT);

    return () => clearTimeout(fallback);
  }, []);

  // Once the reveal finishes, remove the overlay entirely so it never blocks
  // clicks or repaints on subsequent client navigations.
  if (done) return null;

  return (
    <div ref={overlayRef} className="intro-overlay">
      <div ref={gridRef} className="intro-grid" />
    </div>
  );
}
