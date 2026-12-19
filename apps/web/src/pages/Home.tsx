import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { Job, Meta } from "@dxd/contract";
import { api } from "../lib/api";
import { asset, telHref, waHref, useTitle } from "../lib/format";
import { JobCard } from "../components/JobCard";
import { useSite } from "../components/Layout";

export function Home() {
  useTitle("Práca v Nemecku");
  const site = useSite();
  const nav = useNavigate();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState(""); const [prof, setProf] = useState(""); const [city, setCity] = useState("");
  useEffect(() => {
    api.featuredJobs().then(setJobs);
    api.meta().then(setMeta);
    api.listJobs({ pageSize: 1 }).then((r) => setTotal(r.total));
  }, []);
  const go = (e: React.FormEvent) => { e.preventDefault(); nav(`/prace?${new URLSearchParams({ ...(q && { q }), ...(prof && { profession: prof }), ...(city && { city }) })}`); };
  const phone = site?.phoneSk ?? "+421 948 884 804";
  return (
    <>
      <section className="hero on-dark">
        <div className="wrap">
          <span className="eyebrow">DXD industrial workforce</span>
          <h1>{site?.heroTitle ?? "Práca v Nemecku pre slovenských remeselníkov"}</h1>
          <p>{site?.heroSubtitle}</p>
          <form className="search" onSubmit={go}>
            <input placeholder="Hľadať: elektrikár, zvárač…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Hľadať" />
            <select value={prof} onChange={(e) => setProf(e.target.value)} aria-label="Profesia"><option value="">Všetky profesie</option>{meta?.professions.map((p) => <option key={p.key} value={p.key}>{p.label} ({p.count})</option>)}</select>
            <select value={city} onChange={(e) => setCity(e.target.value)} aria-label="Mesto"><option value="">Celé Nemecko</option>{meta?.cities.map((c) => <option key={c.city} value={c.city}>{c.city}</option>)}</select>
            <button className="btn">Hľadať ponuky</button>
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
          <div className="refs">
            {[["welding-sparks.jpg", "Zváranie", "Priemyselná výroba, Bavorsko"], ["scaffold-worker.jpg", "Lešenie", "Bytová výstavba, Hamburg"], ["building.jpg", "Montáž", "Administratívna budova, Frankfurt"]].map(([f, t, s]) => (
              <figure key={f}><img src={asset(`photos/${f}`)} alt={t} loading="lazy" /><figcaption><b>{t}</b><span>{s}</span></figcaption></figure>
            ))}
          </div>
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
