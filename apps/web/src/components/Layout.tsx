import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { api, type PublicSite } from "../lib/api";
import { asset, telHref, waHref } from "../lib/format";

export function useSite() {
  const [s, setS] = useState<PublicSite | null>(null);
  useEffect(() => { api.site().then(setS).catch(() => {}); }, []);
  return s;
}

export function Layout() {
  const site = useSite();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => { setOpen(false); if (!loc.hash) window.scrollTo(0, 0); }, [loc.pathname]);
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
