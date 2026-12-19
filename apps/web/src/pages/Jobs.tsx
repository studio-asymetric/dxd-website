import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import type { Job, JobFilters, Meta, Paged } from "@dxd/contract";
import { DURATION_LABELS } from "@dxd/contract";
import { api } from "../lib/api";
import { useTitle } from "../lib/format";
import { JobCard } from "../components/JobCard";
import { JobsMap } from "../components/Map";

export function Jobs() {
  useTitle("Ponuky práce");
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const [meta, setMeta] = useState<Meta | null>(null);
  const [res, setRes] = useState<Paged<Job> | null>(null);
  const [view, setView] = useState<"list" | "map">("list");
  useEffect(() => { api.meta().then(setMeta); }, []);
  const f: JobFilters = {
    q: sp.get("q") ?? "", profession: sp.get("profession") ?? "", city: sp.get("city") ?? "",
    tags: sp.get("tags")?.split(",").filter(Boolean) ?? [], contractType: (sp.get("contractType") ?? "") as JobFilters["contractType"],
    durationType: (sp.get("durationType") ?? "") as JobFilters["durationType"], minRate: sp.get("minRate") ? Number(sp.get("minRate")) : undefined,
    accommodation: sp.get("accommodation") === "1", sort: (sp.get("sort") ?? "newest") as JobFilters["sort"], page: Number(sp.get("page") ?? 1),
    pageSize: view === "map" ? 100 : 12,
  };
  const fromSp = () => ({ q: sp.get("q") ?? "", profession: sp.get("profession") ?? "", city: sp.get("city") ?? "", contractType: sp.get("contractType") ?? "", durationType: sp.get("durationType") ?? "", minRate: sp.get("minRate") ?? "", sort: sp.get("sort") ?? "newest", accommodation: sp.get("accommodation") === "1", tags: sp.get("tags")?.split(",").filter(Boolean) ?? [] });
  const emptyDraft = { q: "", profession: "", city: "", contractType: "", durationType: "", minRate: "", sort: "newest", accommodation: false, tags: [] as string[] };
  const [draft, setDraft] = useState(fromSp);
  const [advOpen, setAdvOpen] = useState(false);
  const toggleDraftTag = (t: string) => setDraft((d) => ({ ...d, tags: d.tags.some((x) => x.toLowerCase() === t.toLowerCase()) ? d.tags.filter((x) => x.toLowerCase() !== t.toLowerCase()) : [...d.tags, t] }));
  /** Write the chosen values into the URL; the results below follow the URL. */
  const apply = (v: Partial<typeof emptyDraft>) => {
    const n = new URLSearchParams(sp); const all = { ...draft, ...v };
    (["q", "profession", "city", "contractType", "durationType", "minRate"] as const).forEach((k) => (all[k] ? n.set(k, all[k]) : n.delete(k)));
    all.sort && all.sort !== "newest" ? n.set("sort", all.sort) : n.delete("sort");
    all.accommodation ? n.set("accommodation", "1") : n.delete("accommodation");
    all.tags.length ? n.set("tags", all.tags.join(",")) : n.delete("tags");
    n.delete("page"); setSp(n); setDraft(all);
  };
  const chipDefs: [string, () => void][] = [];
  const labelOf = (list: { key: string; label: string }[] | undefined, k: string) => list?.find((x) => x.key === k)?.label ?? k;
  if (f.profession) chipDefs.push([labelOf(meta?.professions, f.profession!), () => apply({ profession: "" })]);
  if (f.city) chipDefs.push([`Mesto: ${f.city}`, () => apply({ city: "" })]);
  if (f.contractType) chipDefs.push([labelOf(meta?.contractTypes, f.contractType!), () => apply({ contractType: "" })]);
  if (f.durationType) chipDefs.push([DURATION_LABELS[f.durationType], () => apply({ durationType: "" })]);
  if (f.minRate) chipDefs.push([`od ${f.minRate} €/hod.`, () => apply({ minRate: "" })]);
  if (f.accommodation) chipDefs.push(["s ubytovaním", () => apply({ accommodation: false })]);
  f.tags?.forEach((t) => chipDefs.push([t, () => apply({ tags: f.tags!.filter((x) => x !== t) })]));
  const chips = chipDefs;
  const key = sp.toString() + view;
  useEffect(() => { api.listJobs(f).then(setRes); setDraft(fromSp()); }, [key]); // eslint-disable-line
  const set = (k: string, v: string | undefined) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); n.delete("page"); setSp(n, { replace: true }); };
  const open = useCallback((slug: string) => nav(`/prace/${slug}`), [nav]);
  const pages = res ? Math.ceil(res.total / res.pageSize) : 1;
  const wdUrl = `/strazca?${new URLSearchParams({ ...(f.tags?.length && { tags: f.tags.join(",") }), ...(f.profession && { profession: f.profession }), ...(f.city && { city: f.city }) })}`;
  return (
    <div className="page"><div className="wrap">
      <span className="eyebrow">Zákazky v Nemecku</span><h1>Ponuky práce</h1>
      <form className="sbar" onSubmit={(e) => { e.preventDefault(); apply({ q: draft.q }); setAdvOpen(false); }} role="search">
        <input value={draft.q} onChange={(e) => setDraft({ ...draft, q: e.target.value })} placeholder="Čo hľadáš? Napríklad: elektrikár, zvárač, Mníchov" aria-label="Hľadať ponuky" />
        <button type="button" className={`sico ${advOpen ? "on" : ""}`} onClick={() => setAdvOpen(!advOpen)} aria-expanded={advOpen} aria-label="Rozšírené hľadanie" title="Rozšírené hľadanie">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
        </button>
        <button type="submit" className="sico go" aria-label="Hľadať" title="Hľadať">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        </button>
      </form>
      {advOpen && (
        <div className="adv">
          <div className="advhd"><h3>Rozšírené hľadanie</h3><button type="button" className="btn sm ghost" style={{ color: "var(--ink)" }} onClick={() => setAdvOpen(false)}>Zavrieť ✕</button></div>
          <div className="advgrid">
            <div className="fld"><label>1. Profesia</label><select value={draft.profession} onChange={(e) => setDraft({ ...draft, profession: e.target.value })}><option value="">Všetky profesie</option>{meta?.professions.map((p) => <option key={p.key} value={p.key}>{p.label} ({p.count})</option>)}</select></div>
            <div className="fld"><label>2. Mesto alebo región</label><select value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })}><option value="">Celé Nemecko</option>{meta?.cities.map((c) => <option key={c.city} value={c.city}>{c.city} ({c.count})</option>)}</select></div>
            <div className="fld"><label>3. Typ spolupráce</label><select value={draft.contractType} onChange={(e) => setDraft({ ...draft, contractType: e.target.value })}><option value="">Všetky</option>{meta?.contractTypes.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select></div>
            <div className="fld"><label>4. Ako dlho práca trvá</label><select value={draft.durationType} onChange={(e) => setDraft({ ...draft, durationType: e.target.value })}><option value="">Nezáleží</option>{Object.entries(DURATION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
            <div className="fld"><label>5. Najmenej eur za hodinu</label><input type="number" min={0} placeholder="napr. 22" value={draft.minRate} onChange={(e) => setDraft({ ...draft, minRate: e.target.value })} /></div>
            <div className="fld"><label>6. Zoradiť podľa</label><select value={draft.sort} onChange={(e) => setDraft({ ...draft, sort: e.target.value })}><option value="newest">Najnovšie ponuky</option><option value="rate">Najvyššia odmena</option><option value="start">Najskorší nástup</option></select></div>
          </div>
          <label className="check big"><input type="checkbox" checked={draft.accommodation} onChange={(e) => setDraft({ ...draft, accommodation: e.target.checked })} />Len ponuky so zabezpečeným ubytovaním</label>
          <div className="advtags"><b>7. Vyber značky (voliteľné)</b><div className="tagrow">{meta?.tags.filter((t) => !["živnosť", "na dobu určitú"].includes(t.tag)).slice(0, 24).map((t) => <button type="button" key={t.tag} className={`tag ${draft.tags.some((x) => x.toLowerCase() === t.tag.toLowerCase()) ? "on" : ""}`} onClick={() => toggleDraftTag(t.tag)}>{t.tag}</button>)}</div></div>
          <div className="advact">
            <button type="button" className="btn big" onClick={() => { apply(draft); setAdvOpen(false); }}>Zobraziť ponuky</button>
            <button type="button" className="btn ghost" style={{ color: "var(--ink)" }} onClick={() => { setDraft(emptyDraft); apply(emptyDraft); }}>Zrušiť všetky filtre</button>
          </div>
        </div>
      )}
      {chips.length > 0 && <div className="active"><span>Zapnuté filtre:</span>{chips.map(([label, clear]) => <button key={label} className="tag on" onClick={clear}>{label} ✕</button>)}</div>}
      <div className="sechd">
        <b>{res ? `${res.total} ponúk` : "Načítavam…"}</b>
        <div className="tabs" style={{ margin: 0 }}>
          <button className={view === "list" ? "on" : ""} onClick={() => setView("list")}>Zoznam</button>
          <button className={view === "map" ? "on" : ""} onClick={() => setView("map")}>Mapa</button>
          <Link className="btn sm" to={wdUrl}>🔔 Strážca pre toto hľadanie</Link>
        </div>
      </div>
      {res && res.total === 0 && <div className="empty"><h3>Nič sme nenašli</h3><p>Nastav strážcu a pošleme ti e-mail, keď pribudne zodpovedajúca ponuka.</p><Link className="btn" to={wdUrl}>Nastaviť strážcu</Link></div>}
      {view === "list" ? <div className="grid">{res?.items.map((j) => <JobCard key={j.id} job={j} />)}</div> : res && <JobsMap jobs={res.items} onOpen={open} />}
      {view === "list" && pages > 1 && <div className="tabs" style={{ marginTop: 28, justifyContent: "center" }}>{Array.from({ length: pages }, (_, i) => <button key={i} className={res!.page === i + 1 ? "on" : ""} onClick={() => { const n = new URLSearchParams(sp); n.set("page", String(i + 1)); setSp(n); window.scrollTo(0, 0); }}>{i + 1}</button>)}</div>}
    </div></div>
  );
}
