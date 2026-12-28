import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { Job } from "@dxd/contract";
import { FEATURES } from "@dxd/contract";
import { api } from "../lib/api";
import { useTitle, topRate } from "../lib/format";
import { useCached } from "../lib/useCached";
import { ApplyBox } from "../components/ApplyForm";
import { JobCard } from "../components/JobCard";
import { JobsOverviewMap } from "../components/Map";
import { References } from "../components/References";
import { useSite } from "../components/Layout";

/** The map of cities appears only with more offers than this. */
const MAP_MIN_OFFERS = 5;
/** Up to this many offers the homepage lists them all; above it, a selection and a link to the full list. */
const ALL_ON_HOME = 10;
/** Preview only (never in the published build): /dxd/?ponuky=2 shows the homepage as if there were just two offers. */
const PREVIEW_LIMIT = import.meta.env.DEV ? new URLSearchParams(location.search).get("ponuky") : null;
const limited = (jobs: Job[]) => (PREVIEW_LIMIT === null ? jobs : jobs.slice(0, Number(PREVIEW_LIMIT)));

export function Home() {
  useTitle("Práca v Nemecku");
  const site = useSite();
  const nav = useNavigate();
  const featured = useCached("featured", api.featuredJobs).data ?? [];
  const all = useCached("jobs:all", () => api.listJobs({ pageSize: 100 })).data;
  const allJobs = useMemo(() => limited(all?.items ?? []), [all]);
  const total = PREVIEW_LIMIT === null ? all?.total ?? 0 : allJobs.length;
  const jobs = all && total <= ALL_ON_HOME ? allJobs : limited(featured);
  const refs = useCached("references", api.references).data ?? [];
  const [sugg, setSugg] = useState<Job[] | null>(null);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState(""); const [prof, setProf] = useState(""); const [city, setCity] = useState("");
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
  return (
    <>
      <section className="hero on-dark">
        <div className="wrap">
          <h1>{site?.heroTitle ?? "Práca v Nemecku pre slovenských remeselníkov"}</h1>
          <p>{site?.heroSubtitle}</p>
          <form className="search sbar" onSubmit={go} onFocus={() => setOpen(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
            <input placeholder="Čo hľadáš? Napríklad: elektrikár, zvárač, Mníchov" value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} aria-label="Hľadať" autoComplete="off" />
            <Link to={`/prace${q ? `?q=${encodeURIComponent(q)}` : ""}`} state={{ filters: true }} className="sico" aria-label="Rozšírené hľadanie" title="Rozšírené hľadanie (všetky filtre)"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg></Link>
            <button type="submit" className="sico go" aria-label="Hľadať" title="Hľadať"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg></button>
            {open && sugg && (
              <div className="sugg" role="listbox">
                {sugg.length === 0 ? <div className="none">Nič sme nenašli. Skús iné slovo{FEATURES.watchdog && " alebo si nastav strážcu ponúk"}.</div> : sugg.map((j) => (
                  <Link key={j.id} to={`/prace/${j.slug}`} role="option"><span><b>{j.title}</b><small>{j.location.city}</small></span><em>{topRate(j).amount.toLocaleString("sk-SK")} €{topRate(j).unit === "hour" ? "/hod." : "/mes."}</em></Link>
                ))}
                {sugg.length > 0 && <button type="submit" className="all">Zobraziť všetky výsledky →</button>}
              </div>
            )}
          </form>
        </div>
      </section>

      <section className="sec alt offers" id="ponuky">
        <div className="wrap">
          <div className="sechd">
            <h2>{jobs.length === 1 ? "Aktuálna ponuka" : "Aktuálne ponuky"}</h2>
            {total > ALL_ON_HOME && <Link to="/prace" className="btn">Všetky ponuky →</Link>}
          </div>
          {all && total === 0 && <p className="lead">Práve nemáme otvorenú zákazku. <Link to="/#praca">Nechaj nám číslo</Link> a ozveme sa, keď pribudne.</p>}
          <div className={`grid ${jobs.length <= 2 ? `few${jobs.length}` : ""}`}>{jobs.map((j) => <JobCard key={j.id} job={j} />)}</div>
        </div>
      </section>

      {refs.length > 0 && (
        <section className="sec" id="referencie">
          <div className="wrap">
            <h2>Referencie</h2>
            <References items={refs} />
          </div>
        </section>
      )}

      {/* With only a few offers the map would look empty. */}
      {FEATURES.homeMap && total > MAP_MIN_OFFERS && (
        <section className="mapsec" id="mapa">
          <JobsOverviewMap jobs={allJobs} onCity={(city) => nav(`/prace?city=${encodeURIComponent(city)}`)} />
          <div className="mapov">
            <div className="wrap">
              <h2>Kde práve hľadáme ľudí</h2>
              <Link to="/prace" className="btn">Všetky ponuky →</Link>
            </div>
          </div>
        </section>
      )}

      <section className="sec alt" id="praca">
        <div className="wrap general">
          <div><h2>Nenašiel si svoju ponuku?</h2><p className="lead">Prihlás sa podľa profesie. Ozveme sa, keď budeme mať vhodnú zákazku.</p></div>
          <ApplyBox title="Hľadám prácu" />
        </div>
      </section>

      <section className="sec dark" id="sluzby">
        <div className="wrap">
          <h2>Kvalifikovaní ľudia pre vaše projekty</h2>
          <div className="svc">
            {[["Elektrikári", "Priemyselné a domáce inštalácie, rozvádzače, fotovoltika."], ["Sádrokartonisti", "Suchá výstavba a interiéry."], ["Montéri", "Oceľové konštrukcie a strojové zariadenia."], ["Montéri vzduchotechniky", "VZT a klimatizačné systémy."], ["Zvárači", "MIG/MAG, TIG, oceľové konštrukcie."], ["Lešenári", "Montáž lešení pre priemysel a bytovú výstavbu."]].map(([t, p]) => <div key={t}><h3>{t}</h3><p>{p}</p></div>)}
          </div>
        </div>
      </section>
    </>
  );
}
