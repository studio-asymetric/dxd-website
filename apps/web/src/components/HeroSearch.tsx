import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { Job } from "@dxd/contract";
import { FEATURES } from "@dxd/contract";
import { api } from "../lib/api";
import { topRate } from "../lib/format";

/** Search with live results for the homepage hero; hidden while FEATURES.heroSearch is off. */
export function HeroSearch() {
  const nav = useNavigate();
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
  );
}
