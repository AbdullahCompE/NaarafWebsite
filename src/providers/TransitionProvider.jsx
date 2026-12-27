import {
  createContext,
  useContext,
  useRef,
  useEffect,
  useCallback,
} from "react";
import gsap from "gsap";
import { useRoute } from "../router";
import { waitForCriticalImages } from "../lib/img";

const ROWS = 4;
const COLS = 16;

// Longest the shutter stays closed waiting for the next page's hero image.
const REVEAL_WAIT = 1500;

const TransitionContext = createContext(null);
export const useTransition = () => useContext(TransitionContext);

export default function TransitionProvider({ children }) {
  const gridRef = useRef(null);
  const blocksRef = useRef([]);
  const pendingReveal = useRef(false);
  // Uses the app's hash router (works under a GitHub Pages subpath) instead of
  // react-router — same shutter behavior, no BrowserRouter / 404-on-refresh.
  const { path, navigate } = useRoute();

  const createGrid = useCallback(() => {
    if (!gridRef.current) return;
    const container = gridRef.current;
    container.innerHTML = "";
    blocksRef.current = [];

    const blockWidth = window.innerWidth / COLS;
    const blockHeight = window.innerHeight / ROWS;

    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const block = document.createElement("div");
        block.className = "transition-block";
        block.style.cssText = `
          width: ${Math.ceil(blockWidth) + 1}px;
          height: ${Math.ceil(blockHeight) + 1}px;
          left: ${Math.floor(col * blockWidth)}px;
          top: ${Math.floor(row * blockHeight)}px;
          transform-origin: ${row % 2 === 0 ? "left" : "right"} center;
        `;
        container.appendChild(block);
        blocksRef.current.push(block);
      }
    }
    gsap.set(blocksRef.current, { scaleX: 0 });
  }, []);

  useEffect(() => {
    createGrid();
    window.addEventListener("resize", createGrid);
    return () => window.removeEventListener("resize", createGrid);
  }, [createGrid]);

  const getRowBlocks = (row) =>
    blocksRef.current.slice(row * COLS, row * COLS + COLS);

  // Cover the screen (blocks scaleX 0 -> 1)
  const animateIn = (onComplete) => {
    const tl = gsap.timeline({ onComplete });
    [0, 1, 2, 3].forEach((row) => {
      tl.to(
        getRowBlocks(row),
        {
          scaleX: 1,
          duration: 0.6,
          ease: "power3.inOut",
          stagger: { each: 0.025, from: row % 2 === 0 ? "start" : "end" },
        },
        "<",
      );
    });
    return tl;
  };

  // Reveal the page (blocks scaleX 1 -> 0)
  const animateOut = (onComplete) => {
    const tl = gsap.timeline({ onComplete });
    [0, 1, 2, 3].forEach((row) => {
      tl.to(
        getRowBlocks(row),
        {
          scaleX: 0,
          duration: 0.6,
          ease: "power3.inOut",
          stagger: { each: 0.025, from: row % 2 === 0 ? "start" : "end" },
        },
        "<",
      );
    });
    return tl;
  };

  // Public API: navigate with the shutter closing first, then opening.
  const navigateWithTransition = useCallback(
    (to) => {
      if (to === path) return;
      animateIn(() => {
        pendingReveal.current = true;
        navigate(to);
      });
    },
    [navigate, path],
  );

  // After the route actually changes, play the reveal — once the new page's
  // hero image is decoded (capped at REVEAL_WAIT), so it never opens onto a
  // blank hero.
  useEffect(() => {
    if (pendingReveal.current) {
      pendingReveal.current = false;
      waitForCriticalImages(REVEAL_WAIT).then(() => animateOut());
    }
  }, [path]);

  return (
    <TransitionContext.Provider value={{ navigateWithTransition }}>
      <div ref={gridRef} className="transition-grid" />
      {children}
    </TransitionContext.Provider>
  );
}
