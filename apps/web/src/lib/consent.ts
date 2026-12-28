import { useSyncExternalStore } from "react";

/**
 * Cookie choice and the Meta pixel. The pixel is not on the page at all until the visitor agrees.
 * Its ID comes from VITE_META_PIXEL_ID at build time; without it nothing is ever loaded.
 */
export type Consent = "all" | "necessary";

const KEY = "dxd_cookies";
const PIXEL_ID = String(import.meta.env.VITE_META_PIXEL_ID ?? "").trim();

type Fbq = ((...args: unknown[]) => void) & { queue: unknown[][]; callMethod?: (...args: unknown[]) => void; loaded: boolean; version: string; push: Fbq };
declare global { interface Window { fbq?: Fbq; _fbq?: Fbq } }

const read = (): Consent | null => {
  try { const v = localStorage.getItem(KEY); return v === "all" || v === "necessary" ? v : null; } catch { return null; }
};
let choice = read();
let open = choice === null;
const listeners = new Set<() => void>();
const changed = () => { snapshot = { choice, open }; listeners.forEach((l) => l()); };
let snapshot = { choice, open };

export const useConsent = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => snapshot);
export const openConsent = () => { open = true; changed(); };

function loadPixel() {
  if (!PIXEL_ID || window.fbq) return;
  // Meta's own loader, written out: calls wait in a queue until the script arrives.
  const fbq = ((...args: unknown[]) => { fbq.callMethod ? fbq.callMethod(...args) : fbq.queue.push(args); }) as Fbq;
  fbq.queue = []; fbq.loaded = true; fbq.version = "2.0"; fbq.push = fbq;
  window.fbq = window._fbq = fbq;
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.append(s);
  // Off, so that Meta does not read button texts and form fields (names, phone numbers) by itself.
  fbq("set", "autoConfig", false, PIXEL_ID);
  fbq("init", PIXEL_ID);
  fbq("track", "PageView");
}

export function setConsent(next: Consent) {
  choice = next; open = false;
  try { localStorage.setItem(KEY, next); } catch { /* private mode: the choice lasts for this visit */ }
  changed();
  if (next === "all") return loadPixel();
  if (!window.fbq) return;
  // Consent withdrawn: remove the pixel's cookies and start again without its script.
  window.fbq("consent", "revoke");
  const parts = location.hostname.split(".");
  const domains = ["", ...parts.map((_, i) => `;domain=.${parts.slice(i).join(".")}`)];
  for (const name of ["_fbp", "_fbc"]) for (const d of domains) document.cookie = `${name}=;path=/;max-age=0${d}`;
  location.reload();
}

/** Tells Meta that an ad led to an application. No personal data goes with it. */
export const trackApplication = () => window.fbq?.("track", "Lead");

if (choice === "all") loadPixel();
