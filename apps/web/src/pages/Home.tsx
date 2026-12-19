import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { Job, Meta, Reference } from "@dxd/contract";
import { api } from "../lib/api";
import { asset, telHref, waHref, useTitle, topRate } from "../lib/format";
import { JobCard } from "../components/JobCard";
import { JobsOverviewMap } from "../components/Map";
import { ReferenceReel } from "../components/ReferenceReel";
import { useSite } from "../components/Layout";

export function Home() {
  useTitle("Práca v Nemecku");
  const site = useSite();
  const nav = useNavigate();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [total, setTotal] = useState(0);
  const [allJobs, setAllJobs] = useState<Job[]>([]);
  const [refs, setRefs] = useState<Reference[]>([]);
  const [sugg, setSugg] = useState<Job[] | null>(null);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState(""); const [prof, setProf] = useState(""); const [city, setCity] = useState("");
  useEffect(() => {
    api.featuredJobs().then(setJobs);
    api.meta().then(setMeta);
    api.references().then(setRefs).catch(() => {});
    api.listJobs({ pageSize: 1 }).then((r) => setTotal(r.total));
    api.listJobs({ pageSize: 100 }).then((r) => setAllJobs(r.items));
  }, []);
  // live results while typing (debounced)
  useEffect(() => {
    if (!q.trim() && !prof && !city) { setSugg(null); return; }
    let stale = false;
    const t = setTimeout(() => {
      api.listJobs({ pageSize: 6, ...(q.trim() && { q: q.trim() }), ...(prof && { profession: prof }), ...(city && { city }) }).then((r) => { if (!stale) setSugg(r.items); }).catch(() => {});
    }, 180);
    return () => { stale = true; clearTimeout(t); };
  }, [q, prof, city]);
  const go = (e: React.FormEvent) => { e.preventDefault(); nav(`/prace?${new URLSearchParams({ ...(q && { q }), ...(prof && { profession: prof }), ...(city && { city }) })}`); };
  const phone = site?.phoneSk ?? "+421 948 884 804";
  return (
    <>
      <section className="hero on-dark">
        <div className="wrap">
          <span className="eyebrow">DXD industrial workforce</span>
          <h1>{site?.heroTitle ?? "Práca v Nemecku pre slovenských remeselníkov"}</h1>
          <p>{site?.heroSubtitle}</p>
          <form className="search sbar" onSubmit={go} onFocus={() => setOpen(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
            <input placeholder="Čo hľadáš? Napríklad: elektrikár, zvárač, Mníchov" value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} aria-label="Hľadať" autoComplete="off" />
            <Link to={`/prace${q ? `?q=${encodeURIComponent(q)}` : ""}`} className="sico" aria-label="Rozšírené hľadanie" title="Rozšírené hľadanie (všetky filtre)"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg></Link>
            <button type="submit" className="sico go" aria-label="Hľadať" title="Hľadať"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg></button>
            {open && sugg && (
              <div className="sugg" role="listbox">
                {sugg.length === 0 ? <div className="none">Nič sme nenašli. Skús iné slovo alebo si nastav strážcu ponúk.</div> : sugg.map((j) => (
                  <Link key={j.id} to={`/prace/${j.slug}`} role="option"><span><b>{j.title}</b><small>{j.location.city}</small></span><em>{topRate(j).amount.toLocaleString("sk-SK")} €{topRate(j).unit === "hour" ? "/hod." : "/mes."}</em></Link>
                ))}
                {sugg.length > 0 && <button type="submit" className="all">Zobraziť všetky výsledky →</button>}
              </div>
            )}
          </form>
          <div className="stats">
            <div><b>{total}</b><span>aktuálnych ponúk</span></div>
            <div><b>{meta?.cities.length ?? "–"}</b><span>miest v Nemecku</span></div>
            <div><b>24 h</b><span>odpoveď náboráru</span></div>
          </div>
        </div>
      </section>

      <section className="sec alt" id="ponuky">
        <div className="wrap">
          <div className="sechd">
            <div><span className="eyebrow">Zákazky v Nemecku</span><h2>Aktuálne ponuky</h2></div>
            <Link to="/prace" className="btn">Všetky ponuky →</Link>
          </div>
          <div className="grid">{jobs.map((j) => <JobCard key={j.id} job={j} />)}</div>
        </div>
      </section>

      <section className="mapsec" id="mapa">
        {allJobs.length > 0 && <JobsOverviewMap jobs={allJobs} />}
        <div className="mapov">
          <div className="wrap">
            <span className="eyebrow">Mapa ponúk</span>
            <h2>Kde práve hľadáme ľudí</h2>
            <p>{allJobs.length} ponúk v {new Set(allJobs.map((j) => j.location.city)).size} mestách Nemecka</p>
            <Link to="/prace" className="btn">Všetky ponuky →</Link>
          </div>
        </div>
      </section>

      <section className="wd">
        <div className="wrap">
          <div><h2>Strážca ponúk</h2><p>Nastav si profesiu a mesto. Keď sa objaví nová ponuka, pošleme ti e-mail ešte skôr, než ju uvidia ostatní.</p></div>
          <Link to="/strazca" className="btn light">Nastaviť strážcu</Link>
        </div>
      </section>

      <section className="sec" id="o-nas">
        <div className="wrap">
          <span className="eyebrow">01 / O nás</span><h2>Spoľahlivo. Flexibilne. Pripravení.</h2>
          <p className="lead">DXD s.r.o. stojí za presnosťou, spoľahlivosťou a odbornosťou v priemysle. Prepájame kvalifikovaných ľudí s náročnými projektmi.</p>
          <div className="cards4">
            {[["Spoľahlivosť", "Garantujeme včasné nasadenie kvalifikovaných pracovníkov na projekty v Európe."], ["Skúsenosti", "Dlhoročné know-how pri sprostredkovaní odborníkov pre stavebné a priemyselné projekty."], ["Flexibilita", "Prispôsobujeme sa konkrétnym požiadavkám projektov a harmonogramom."], ["Kvalita", "Vysoko kvalifikovaní odborníci s preukázanou praxou pre európsky trh."]].map(([t, p]) => <div className="c4" key={t}><h3>{t}</h3><p>{p}</p></div>)}
          </div>
        </div>
      </section>

      <section className="sec dark" id="sluzby">
        <div className="wrap">
          <span className="eyebrow">02 / Služby</span><h2>Kvalifikovaní ľudia pre vaše projekty</h2>
          <div className="svc">
            {[["Elektrikári", "Priemyselné a domáce inštalácie, rozvádzače, fotovoltika."], ["Sádrokartonisti", "Suchá výstavba a interiéry."], ["Montéri", "Oceľové konštrukcie a strojové zariadenia."], ["Montéri vzduchotechniky", "VZT a klimatizačné systémy."], ["Zvárači", "MIG/MAG, TIG, oceľové konštrukcie."], ["Lešenári", "Montáž lešení pre priemysel a bytovú výstavbu."]].map(([t, p]) => <div key={t}><h3>{t}</h3><p>{p}</p></div>)}
          </div>
        </div>
      </section>

      <section className="sec alt" id="referencie">
        <div className="wrap">
          <span className="eyebrow">03 / Referencie</span><h2>Skutočná práca, skutoční ľudia</h2>
          {refs.length > 0 && <ReferenceReel items={refs} />}
        </div>
      </section>

      <section className="sec dark">
        <div className="wrap" style={{ display: "flex", gap: 30, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
          <div><h2>Ozvi sa nám ešte dnes</h2><p className="lead">Zavolaj alebo napíš na WhatsApp. Slovensky, bez zbytočných otázok.</p></div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <a className="btn" href={telHref(phone)}>Zavolať {phone}</a>
            <a className="btn ghost" href={waHref(phone, "Dobrý deň, mám záujem o prácu v Nemecku.")}>WhatsApp</a>
          </div>
        </div>
      </section>
    </>
  );
}
