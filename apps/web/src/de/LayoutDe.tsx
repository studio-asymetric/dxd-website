import { useEffect, useLayoutEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { CookieBar } from "../components/CookieBar";
import { useSite } from "../components/Layout";
import { COMPANY } from "../lib/company";
import { openConsent } from "../lib/consent";
import { addressDe, asset, telHref } from "../lib/format";
import { useScrollMemory } from "../lib/useScrollMemory";

/** Header and footer of the German pages for companies. Workers use the Slovak site in components/Layout. */
export function LayoutDe() {
  const site = useSite();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useScrollMemory();
  useEffect(() => { setOpen(false); }, [loc]);
  useLayoutEffect(() => { document.documentElement.lang = "de"; return () => { document.documentElement.lang = "sk"; }; }, []);
  const phoneDe = site?.phoneDe ?? "+49 179 156 1816", phoneSk = site?.phoneSk ?? "+421 948 884 804", email = site?.email ?? "info@dxdgroup.eu";
  return (
    <>
      <header className="hdr">
        <div className="wrap">
          <Link to="/de"><img src={asset("brand/dxd-02-skratene-horizontalne-biela.svg")} alt="DXD" /></Link>
          <button className="burger" onClick={() => setOpen(!open)} aria-label="Menü" aria-expanded={open}>☰</button>
          <nav className={open ? "open" : ""}>
            <Link to="/de#leistungen">Dienstleistungen</Link>
            <Link to="/de#referenzen">Referenzen</Link>
            <Link to="/de#ueber-uns">Über uns</Link>
            <Link to="/de#kontakt">Kontakt</Link>
            <Link to="/" className="lang" lang="sk" hrefLang="sk" aria-label="Slovensky, pre remeselníkov">SK</Link>
            <Link className="call" to="/unternehmen">Personal anfragen</Link>
          </nav>
        </div>
      </header>
      <Outlet />
      <footer className="ftr">
        <div className="wrap">
          <div>
            <img src={asset("brand/dxd-01-primarne-horizontalne-biela.svg")} alt="DXD industrial workforce" style={{ height: 52 }} />
            <p>Ihr zuverlässiger Partner für qualifizierte Fachkräfte.</p>
          </div>
          <div>
            <b>Kontakt</b>
            <a href={telHref(phoneDe)}>DE {phoneDe}</a>
            <a href={telHref(phoneSk)}>SK {phoneSk}</a>
            <a href={`mailto:${email}`}>{email}</a>
            <span>{addressDe(site?.address)}</span>
          </div>
          <div>
            <b>Website</b>
            <Link to="/unternehmen">Personal anfragen</Link>
            <Link to="/datenschutz">Datenschutz</Link>
            <button type="button" onClick={openConsent}>Cookie-Einstellungen</button>
            <Link to="/" lang="sk" hrefLang="sk">Pre remeselníkov (SK)</Link>
          </div>
          <div className="cp">© 2026 {COMPANY.name}, IČO {COMPANY.ico}, {COMPANY.registerDe}.</div>
        </div>
      </footer>
      <CookieBar lang="de" />
    </>
  );
}
