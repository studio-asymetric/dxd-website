import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigationType } from "react-router-dom";
import { api, type PublicSite } from "../lib/api";
import { asset, telHref, waHref } from "../lib/format";

export function useSite() {
  const [s, setS] = useState<PublicSite | null>(null);
  useEffect(() => { api.site().then(setS).catch(() => {}); }, []);
  return s;
}

/**
 * Keeps the scroll position on reload and on back/forward, scrolls to the top only on new navigation.
 * Pages load their data asynchronously, so a restore waits (up to ~3 s) until the page is tall enough.
 */
function useScrollMemory() {
  const loc = useLocation();
  const type = useNavigationType();
  const key = `dxd_scroll:${loc.key}`;
  useEffect(() => { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; }, []);
  useEffect(() => {
    // Written on every scroll event (cheap) so the value is never stale or clamped by the next page.
    const save = () => sessionStorage.setItem(key, String(window.scrollY));
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, [key]);
  useEffect(() => {
    const saved = Number(sessionStorage.getItem(key));
    // POP = back/forward; the first render after a reload also reuses the stored entry key.
    if ((type === "POP" || performance.getEntriesByType("navigation").some((n) => (n as PerformanceNavigationTiming).type === "reload")) && saved > 0) {
      const start = performance.now();
      let raf = 0;
      const tryScroll = () => {
        window.scrollTo(0, saved);
        if (Math.abs(window.scrollY - saved) > 2 && performance.now() - start < 3000) raf = requestAnimationFrame(tryScroll);
      };
      tryScroll();
      return () => cancelAnimationFrame(raf);
    }
    if (!loc.hash) window.scrollTo(0, 0);
  }, [loc.pathname]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function Layout() {
  const site = useSite();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useScrollMemory();
  useEffect(() => { setOpen(false); }, [loc.pathname]);
  useEffect(() => {
    if (loc.hash) setTimeout(() => document.getElementById(loc.hash.slice(1))?.scrollIntoView({ behavior: "smooth" }), 80);
  }, [loc.hash, loc.pathname]);
  const logo = asset("brand/dxd-02-skratene-horizontalne-biela.svg");
  const phone = site?.phoneSk ?? "+421 948 884 804";
  return (
    <>
      <div className="demo">DEMO – ukážkové dáta, žiadne reálne ponuky</div>
      <header className="hdr">
        <div className="wrap">
          <Link to="/"><img src={logo} alt="DXD" /></Link>
          <button className="burger" onClick={() => setOpen(!open)} aria-label="Menu">☰</button>
          <nav className={open ? "open" : ""}>
            <NavLink to="/prace">Ponuky</NavLink>
            <Link to="/#o-nas">O nás</Link>
            <Link to="/#sluzby">Služby</Link>
            <Link to="/#referencie">Referencie</Link>
            <NavLink to="/strazca">Strážca ponúk</NavLink>
            <NavLink to="/kontakt">Kontakt</NavLink>
            <a className="call" href={telHref(phone)}>{phone}</a>
          </nav>
        </div>
      </header>
      <Outlet />
      <footer className="ftr">
        <div className="wrap">
          <div>
            <img src={asset("brand/dxd-01-primarne-horizontalne-biela.svg")} alt="DXD industrial workforce" style={{ height: 52 }} />
            <p>Spoľahlivý partner pre kvalifikovaných remeselníkov na projektoch v Nemecku.</p>
          </div>
          <div>
            <b>Kontakt</b>
            <a href={telHref(phone)}>SK {phone}</a>
            <a href={telHref(site?.phoneDe ?? "+49 179 156 1816")}>DE {site?.phoneDe ?? "+49 179 156 1816"}</a>
            <a href={waHref(phone)}>WhatsApp</a>
            <a href={`mailto:${site?.email ?? "info@dxdgroup.eu"}`}>{site?.email ?? "info@dxdgroup.eu"}</a>
            <span>{site?.address ?? "Mostová 27, 034 01 Ružomberok"}</span>
          </div>
          <div>
            <b>Web</b>
            <Link to="/prace">Ponuky práce</Link><Link to="/strazca">Strážca ponúk</Link><Link to="/gdpr">Ochrana údajov</Link><Link to="/obchodne-podmienky">Podmienky</Link>
            <Link to="/admin">Admin (demo)</Link>
          </div>
          <div className="cp">© 2026 DXD s.r.o. Všetky práva vyhradené.</div>
        </div>
      </footer>
    </>
  );
}
