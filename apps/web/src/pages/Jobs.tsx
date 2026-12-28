import { useCallback, useState } from "react";
import { useLocation, useNavigate, useSearchParams, Link } from "react-router-dom";
import type { JobFilters } from "@dxd/contract";
import { DURATION_LABELS, FEATURES } from "@dxd/contract";
import { api } from "../lib/api";
import { jobsText, useTitle } from "../lib/format";
import { useCached } from "../lib/useCached";
import { JobCard } from "../components/JobCard";
import { JobsMap } from "../components/Map";

/** Up to this many offers the list has no search and filters. */
const FEW_OFFERS = 10;

export function Jobs() {
  useTitle("Ponuky práce");
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  // Phones only: the detailed filters stay behind a button so the jobs come first (the hero cog opens them directly).
  const [adv, setAdv] = useState(Boolean(useLocation().state?.filters));
  const meta = useCached("meta", api.meta).data;
  // In the address, so going back from a job returns to the same view.
  const view = sp.get("view") === "map" ? "map" : "list";
  const f: JobFilters = {
    q: sp.get("q") ?? "", profession: sp.get("profession") ?? "", city: sp.get("city") ?? "",
    tags: sp.get("tags")?.split(",").filter(Boolean) ?? [], contractType: (sp.get("contractType") ?? "") as JobFilters["contractType"],
    durationType: (sp.get("durationType") ?? "") as JobFilters["durationType"], minRate: sp.get("minRate") ? Number(sp.get("minRate")) : undefined,
    accommodation: sp.get("accommodation") === "1", sort: (sp.get("sort") ?? "newest") as JobFilters["sort"], page: Number(sp.get("page") ?? 1),
    pageSize: view === "map" ? 100 : 12,
  };
  const res = useCached(`jobs:${JSON.stringify(f)}`, () => api.listJobs(f), true).data;
  const set = (k: string, v: string | undefined) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); n.delete("page"); setSp(n, { replace: true }); };
  const setView = (v: "list" | "map") => { const n = new URLSearchParams(sp); v === "map" ? n.set("view", v) : n.delete("view"); setSp(n, { replace: true }); };
  const toggleTag = (t: string) => { const cur = new Set(f.tags); cur.has(t) ? cur.delete(t) : cur.add(t); set("tags", [...cur].join(",")); };
  const open = useCallback((slug: string) => nav(`/prace/${slug}`), [nav]);
  const pages = res ? Math.ceil(res.total / res.pageSize) : 1;
  const wdUrl = `/strazca?${new URLSearchParams({ ...(f.tags?.length && { tags: f.tags.join(",") }), ...(f.profession && { profession: f.profession }), ...(f.city && { city: f.city }) })}`;
  // While everything fits on one screen or two there is nothing to filter; the filters come back when one is set by a link.
  const few = meta !== undefined && meta.professions.reduce((n, p) => n + p.count, 0) <= FEW_OFFERS;
  const active = [f.profession, f.city, f.contractType, f.durationType, f.minRate, f.accommodation].filter(Boolean).length + (f.tags?.length ?? 0);
  const showResults = () => { setAdv(false); requestAnimationFrame(() => document.getElementById("vysledky")?.scrollIntoView()); };
  return (
    <div className="page"><div className="wrap">
      <h1>Ponuky práce</h1>
      {(!few || active > 0 || f.q) && <div className={`jobsearch ${adv ? "open" : ""}`}>
      <div className="filters" id="filtre">
        <div className="fld main"><label>Hľadať</label><input value={f.q} onChange={(e) => set("q", e.target.value)} placeholder="elektrikár, Mníchov…" /></div>
        <button type="button" className="btn big advbtn" onClick={() => setAdv(!adv)} aria-expanded={adv} aria-controls="filtre">{adv ? "Skryť podrobné vyhľadávanie" : "Podrobné vyhľadávanie"}{active > 0 && ` (${active})`}</button>
        <div className="fld"><label>Profesia</label><select value={f.profession} onChange={(e) => set("profession", e.target.value)}><option value="">Všetky</option>{meta?.professions.map((p) => <option key={p.key} value={p.key}>{p.label} ({p.count})</option>)}</select></div>
        <div className="fld"><label>Mesto / región</label><select value={f.city} onChange={(e) => set("city", e.target.value)}><option value="">Celé Nemecko</option>{meta?.cities.map((c) => <option key={c.city} value={c.city}>{c.city} ({c.count})</option>)}</select></div>
        <div className="fld"><label>Typ spolupráce</label><select value={f.contractType} onChange={(e) => set("contractType", e.target.value)}><option value="">Všetky</option>{meta?.contractTypes.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select></div>
        <div className="fld"><label>Trvanie</label><select value={f.durationType} onChange={(e) => set("durationType", e.target.value)}><option value="">Všetky</option>{Object.entries(DURATION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div className="fld"><label>Min. sadzba €/hod.</label><input type="number" min={0} value={f.minRate ?? ""} onChange={(e) => set("minRate", e.target.value)} /></div>
        <div className="fld"><label>Zoradiť</label><select value={f.sort} onChange={(e) => set("sort", e.target.value)}><option value="newest">Najnovšie</option><option value="rate">Najvyššia sadzba</option><option value="start">Najskorší nástup</option></select></div>
        <label className="check"><input type="checkbox" checked={f.accommodation} onChange={(e) => set("accommodation", e.target.checked ? "1" : undefined)} />Ubytovanie</label>
      </div>
      <div className="tagrow">{meta?.tags.filter((t) => !["živnosť", "na dobu určitú", "nemčina komunikatívna"].includes(t.tag)).slice(0, 24).map((t) => <button key={t.tag} className={`tag ${f.tags?.some((x) => x.toLowerCase() === t.tag.toLowerCase()) ? "on" : ""}`} onClick={() => toggleTag(t.tag)}>{t.tag}</button>)}</div>
      <button type="button" className="btn big showres" onClick={showResults}>{res ? `Zobraziť ponuky (${res.total})` : "Zobraziť ponuky"}</button>
      </div>}
      <div className="sechd" id="vysledky">
        <b>{res ? jobsText(res.total) : "Načítavam…"}</b>
        <div className="tabs" style={{ margin: 0 }}>
          <button className={view === "list" ? "on" : ""} onClick={() => setView("list")}>Zoznam</button>
          <button className={view === "map" ? "on" : ""} onClick={() => setView("map")}>Mapa</button>
          {FEATURES.watchdog && <Link className="btn sm" to={wdUrl}>🔔 Strážca pre toto hľadanie</Link>}
        </div>
      </div>
      {res && res.total === 0 && <div className="empty"><h3>Nič sme nenašli</h3>{FEATURES.watchdog ? <><p>Nastav strážcu a pošleme ti e-mail, keď pribudne zodpovedajúca ponuka.</p><Link className="btn" to={wdUrl}>Nastaviť strážcu</Link></> : <><p>Nechaj nám číslo a profesiu. Ozveme sa, keď budeme mať prácu pre teba.</p><Link className="btn" to="/kontakt">Vyplniť prihlášku</Link></>}</div>}
      {view === "list" ? <div className={`grid ${res && res.total > 0 && res.total <= 2 ? `few${res.total}` : ""}`}>{res?.items.map((j) => <JobCard key={j.id} job={j} />)}</div> : res && <JobsMap jobs={res.items} onOpen={open} />}
      {view === "list" && pages > 1 && <div className="tabs" style={{ marginTop: 28, justifyContent: "center" }}>{Array.from({ length: pages }, (_, i) => <button key={i} className={res!.page === i + 1 ? "on" : ""} onClick={() => { const n = new URLSearchParams(sp); n.set("page", String(i + 1)); setSp(n); }}>{i + 1}</button>)}</div>}
    </div></div>
  );
}
