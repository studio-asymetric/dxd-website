import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { FEATURES } from "@dxd/contract";
import { api } from "../lib/api";
import { asset, telHref, waHref } from "../lib/format";
import { COMPANY } from "../lib/company";
import { openConsent } from "../lib/consent";
import { useCached } from "../lib/useCached";
import { useScrollMemory } from "../lib/useScrollMemory";
import { CookieBar } from "./CookieBar";

export function useSite() {
  return useCached("site", api.site).data ?? null;
}

export function Layout() {
  const site = useSite();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useScrollMemory();
  useEffect(() => { setOpen(false); }, [loc.pathname]);
  const logo = asset("brand/dxd-02-skratene-horizontalne-biela.svg");
  const phone = site?.phoneSk ?? "+421 948 884 804";
  return (
    <>
      <header className="hdr">
        <div className="wrap">
          <Link to="/"><img src={logo} alt="DXD" /></Link>
          <button className="burger" onClick={() => setOpen(!open)} aria-label="Menu">☰</button>
          <nav className={open ? "open" : ""}>
            <NavLink to="/prace">Ponuky</NavLink>
            <Link to="/#referencie">Referencie</Link>
            <Link to="/#sluzby">Služby</Link>
            {FEATURES.watchdog && <NavLink to="/strazca">Strážca ponúk</NavLink>}
            <NavLink to="/kontakt">Kontakt</NavLink>
            <Link to="/de" className="lang" lang="de" hrefLang="de" aria-label="Deutsch, für Unternehmen">DE</Link>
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
            <Link to="/prace">Ponuky práce</Link>{FEATURES.watchdog && <Link to="/strazca">Strážca ponúk</Link>}<Link to="/gdpr">Ochrana údajov</Link><Link to="/obchodne-podmienky">Podmienky</Link>
            <Link to="/de" lang="de" hrefLang="de">Für Unternehmen (DE)</Link>
            <button type="button" onClick={openConsent}>Nastavenie cookies</button>
            {import.meta.env.VITE_API_MODE !== "dxd" && <Link to="/admin">Admin (demo)</Link>}
          </div>
          <div className="cp">© 2026 {COMPANY.name}, IČO {COMPANY.ico}, {COMPANY.registerSk}.</div>
        </div>
      </footer>
      <CookieBar />
    </>
  );
}
