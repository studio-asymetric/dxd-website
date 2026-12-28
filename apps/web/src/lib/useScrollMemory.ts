import { useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

type Saved = { y: number; height: number };

const PREFIX = "dxd_scroll:";
const read = (key: string): Saved | null => {
  try { const v = JSON.parse(sessionStorage.getItem(key) ?? "null"); return typeof v?.y === "number" ? v : null; } catch { return null; }
};
const pageHeight = () => document.documentElement.scrollHeight;

history.scrollRestoration = "manual";
// Every address opened from outside the app gets the history key "default", so forget what an earlier visit left there.
if ((performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "navigate") {
  Object.keys(sessionStorage).filter((k) => k.startsWith(`${PREFIX}default:`)).forEach((k) => sessionStorage.removeItem(k));
}

/**
 * Back, forward and reload open the page where the visitor left it, without any scroll animation.
 * New pages open at the top (or at their #anchor). Replaced addresses (filters) leave the scroll alone.
 */
export function useScrollMemory() {
  const loc = useLocation();
  const type = useNavigationType();
  const key = `${PREFIX}${loc.key}:${loc.pathname}${loc.search}`;
  const visit = useRef({ key: "", path: "", newPage: true });
  // Layout effect: runs before the browser paints, so the top of the page never flashes.
  useLayoutEffect(() => {
    if (visit.current.key !== key) visit.current = { key, path: loc.pathname, newPage: visit.current.path !== loc.pathname };
    const saved = type === "POP" ? read(key) : null;
    let raf = 0, restoring = false;
    const save = () => { if (!restoring) sessionStorage.setItem(key, JSON.stringify({ y: window.scrollY, height: pageHeight() })); };
    const stop = () => { restoring = false; cancelAnimationFrame(raf); };

    if (saved) {
      // After a reload the content is still loading: hold the position until the page has its old height,
      // for at most 3 s, and let go as soon as the visitor scrolls.
      const start = performance.now();
      restoring = true;
      const hold = () => {
        window.scrollTo(0, saved.y);
        if (pageHeight() >= saved.height - 2 || performance.now() - start > 3000) stop();
        else raf = requestAnimationFrame(hold);
      };
      hold();
    } else if (loc.hash && visit.current.newPage) {
      // Coming from another page: open right at the section, and stay on it while content above it loads.
      const start = performance.now();
      const follow = () => {
        const el = document.getElementById(loc.hash.slice(1));
        // A sticky target (the application form on wide screens) moves along with the page, so scrolling to it would
        // never arrive. It is already in view beside the text: open at the top.
        if (!el || getComputedStyle(el).position === "sticky") window.scrollTo(0, 0);
        else el.scrollIntoView();
        if (performance.now() - start < 3000) raf = requestAnimationFrame(follow);
      };
      follow();
    } else if (loc.hash) {
      document.getElementById(loc.hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
    } else if (type === "PUSH") {
      window.scrollTo(0, 0);
    }
    save();

    const userInput = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    userInput.forEach((e) => window.addEventListener(e, stop, { passive: true }));
    window.addEventListener("scroll", save, { passive: true });
    return () => {
      stop();
      userInput.forEach((e) => window.removeEventListener(e, stop));
      window.removeEventListener("scroll", save);
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
}
