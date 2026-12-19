import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import type { Job, Meta, Watchdog, WatchdogFrequency } from "@dxd/contract";
import { api } from "../lib/api";
import { useTitle } from "../lib/format";
import { JobCard } from "../components/JobCard";

export function WatchdogPage() {
  useTitle("Strážca ponúk");
  const [sp] = useSearchParams();
  const [meta, setMeta] = useState<Meta | null>(null);
  const [tags, setTags] = useState<string[]>(sp.get("tags")?.split(",").filter(Boolean) ?? []);
  const [cities, setCities] = useState<string[]>(sp.get("city") ? [sp.get("city")!] : []);
  const [email, setEmail] = useState(""); const [freq, setFreq] = useState<WatchdogFrequency>("both");
  const [minRate, setMinRate] = useState(""); const [count, setCount] = useState<number | null>(null);
  const [done, setDone] = useState(false); const [err, setErr] = useState("");
  useEffect(() => { api.meta().then(setMeta); }, []);
  useEffect(() => { api.previewWatchdog({ email: "x", tags, cities, frequency: freq, minRate: minRate ? Number(minRate) : undefined }).then((r) => setCount(r.matching)).catch(() => {}); }, [tags, cities, minRate]); // eslint-disable-line
  const tog = (arr: string[], set: (a: string[]) => void, v: string) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (!tags.length && !cities.length) return setErr("Vyber aspoň jednu profesiu, tag alebo mesto.");
    try { await api.createWatchdog({ email, tags, cities, frequency: freq, minRate: minRate ? Number(minRate) : undefined }); setDone(true); } catch (x) { setErr((x as Error).message); }
  };
  const profTags = meta?.professions.map((p) => p.label.toLowerCase()) ?? [];
  const other = meta?.tags.filter((t) => !profTags.includes(t.tag) && !meta.cities.some((c) => c.city === t.tag)).slice(0, 14) ?? [];
  return (
    <div className="page"><div className="wrap" style={{ maxWidth: 860 }}>
      <span className="eyebrow">Strážca ponúk</span><h1>Ponuky ťa nájdu samy</h1>
      <p>Vyber profesie, tagy a mestá. Keď pribudne zodpovedajúca ponuka, pošleme ti e-mail. Tagy sa spájajú (musia platiť všetky), mestá sa dopĺňajú (stačí jedno).</p>
      {done ? <div className="msg">Hotovo! Poslali sme ti e-mail s potvrdením. Klikni na odkaz v ňom a strážca sa aktivuje. (V ukážke ho nájdeš v admin zóne, v časti E-maily.)</div> : (
        <form className="form" onSubmit={submit}>
          <div className="panel"><h3>Čo hľadáš</h3><div className="tagrow">{[...profTags, ...other.map((t) => t.tag)].map((t) => <button type="button" key={t} className={`tag ${tags.includes(t) ? "on" : ""}`} onClick={() => tog(tags, setTags, t)}>{t}</button>)}</div></div>
          <div className="panel"><h3>Kde</h3><div className="tagrow">{meta?.cities.map((c) => <button type="button" key={c.city} className={`tag ${cities.includes(c.city) ? "on" : ""}`} onClick={() => tog(cities, setCities, c.city)}>{c.city}</button>)}</div>
            <div className="fld" style={{ maxWidth: 240 }}><label>Minimálna sadzba €/hod.</label><input type="number" min={0} value={minRate} onChange={(e) => setMinRate(e.target.value)} /></div></div>
          <div className="panel"><h3>Kam a ako často</h3>
            <div className="fld"><label>E-mail</label><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div className="tabs" style={{ marginTop: 14 }}>{([["instant", "Hneď"], ["daily", "Denný prehľad"], ["both", "Oboje"]] as const).map(([k, l]) => <button type="button" key={k} className={freq === k ? "on" : ""} onClick={() => setFreq(k)}>{l}</button>)}</div>
          </div>
          <div className="msg" style={{ background: "#e8edff", color: "var(--blue)" }}>{count === null ? "…" : `Teraz zodpovedá tvojmu strážcovi ${count} ponúk.`}</div>
          {err && <div className="msg err">{err}</div>}
          <button className="btn">🔔 Zapnúť strážcu</button>
        </form>
      )}
    </div></div>
  );
}

export function WatchdogManage() {
  const { token } = useParams(); const [sp] = useSearchParams();
  const [w, setW] = useState<Watchdog | null>(null); const [jobs, setJobs] = useState<Job[]>([]); const [note, setNote] = useState("");
  useTitle("Môj strážca");
  useEffect(() => {
    (async () => {
      try {
        if (sp.get("potvrdit")) { await api.confirmWatchdog(token!); setNote("Strážca je aktívny. Posielame ti ponuky."); }
        if (sp.get("zrusit")) { await api.cancelWatchdog(token!); setNote("Odber bol zrušený."); }
        const r = await api.getWatchdog(token!); setW(r.watchdog); setJobs(r.matching);
      } catch { setNote("Strážca sa nenašiel."); }
    })();
  }, [token]); // eslint-disable-line
  return (
    <div className="page"><div className="wrap"><h1>Môj strážca</h1>
      {note && <div className="msg">{note}</div>}
      {w && <>
        <p><b>{w.tags.join(" + ") || "všetky ponuky"}</b>{w.cities.length ? ` v ${w.cities.join(" / ")}` : ""} · {w.email} · {w.active ? (w.confirmed ? "aktívny" : "čaká na potvrdenie") : "zrušený"}</p>
        <div className="acts" style={{ marginBottom: 26 }}>
          {w.active && <button className="btn danger sm" onClick={async () => { await api.cancelWatchdog(token!); setW({ ...w, active: false }); setNote("Odber bol zrušený."); }}>Zrušiť odber</button>}
          <Link className="btn sm ghost" style={{ color: "var(--ink)" }} to="/strazca">Nový strážca</Link>
        </div>
        <h3 style={{ marginBottom: 14 }}>Aktuálne zodpovedajúce ponuky</h3>
        <div className="grid">{jobs.map((j) => <JobCard key={j.id} job={j} />)}</div>
      </>}
    </div></div>
  );
}
