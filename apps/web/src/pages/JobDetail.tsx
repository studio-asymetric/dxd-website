import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { Job } from "@dxd/contract";
import { CONTRACT_LABELS, DURATION_LABELS } from "@dxd/contract";
import { api } from "../lib/api";
import { fmtDate, hoursText, photoUrl, rateText, telHref, useTitle, waHref } from "../lib/format";
import { DurationVisual } from "../components/Duration";
import { JobMap } from "../components/Map";
import { JobCard } from "../components/JobCard";

function ApplyForm({ job }: { job: Job }) {
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const hp = useRef<HTMLInputElement>(null);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (hp.current?.value) return;
    const d = new FormData(e.currentTarget);
    setBusy(true); setErr("");
    try {
      let cvBase64: string | undefined;
      if (file) {
        if (file.size > 3_000_000) throw new Error("CV môže mať najviac 3 MB");
        cvBase64 = await new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.readAsDataURL(file); });
      }
      await api.submitApplication({
        jobId: job.id, name: String(d.get("name")), phone: String(d.get("phone")), whatsapp: d.get("whatsapp") === "on", email: String(d.get("email")),
        profession: String(d.get("profession")), hasTradeLicence: d.get("licence") === "on", hasA1: d.get("a1") === "on", languages: String(d.get("languages")),
        ownCar: d.get("car") === "on", ownTools: d.get("tools") === "on", earliestStart: String(d.get("start")), cvFileName: file?.name, cvBase64,
        note: String(d.get("note") ?? ""), gdpr: d.get("gdpr") === "on",
      });
      setDone(true);
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  if (done) return <div className="msg">Ďakujeme! Prihlášku sme prijali, náborár sa ti ozve do 24 hodín. Potvrdenie ti prišlo e-mailom.</div>;
  return (
    <form className="form" onSubmit={submit}>
      <input ref={hp} className="hp" name="website" tabIndex={-1} autoComplete="off" />
      <div className="two"><div className="fld"><label>Meno a priezvisko</label><input name="name" required /></div><div className="fld"><label>Telefón</label><input name="phone" type="tel" required /></div></div>
      <label className="check"><input type="checkbox" name="whatsapp" defaultChecked />Som na WhatsAppe</label>
      <div className="fld"><label>E-mail</label><input name="email" type="email" required /></div>
      <div className="two"><div className="fld"><label>Profesia</label><input name="profession" defaultValue={job.professionLabel} required /></div><div className="fld"><label>Nástup od</label><input name="start" type="date" required /></div></div>
      <div className="fld"><label>Jazyky</label><input name="languages" placeholder="napr. nemčina A2, angličtina B1" /></div>
      <div className="two">
        <label className="check"><input type="checkbox" name="licence" />Mám živnosť</label><label className="check"><input type="checkbox" name="a1" />Mám formulár A1</label>
        <label className="check"><input type="checkbox" name="car" />Vlastné auto</label><label className="check"><input type="checkbox" name="tools" defaultChecked />Vlastné náradie</label>
      </div>
      <div className="fld"><label>Životopis (PDF, voliteľné)</label><input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></div>
      <div className="fld"><label>Poznámka</label><textarea name="note" rows={3} /></div>
      <label className="check"><input type="checkbox" name="gdpr" required />Súhlasím so spracovaním osobných údajov (<Link to="/gdpr" target="_blank">GDPR</Link>)</label>
      {err && <div className="msg err">{err}</div>}
      <button className="btn" disabled={busy}>{busy ? "Odosielam…" : "Odoslať prihlášku"}</button>
    </form>
  );
}

export function JobDetail() {
  const { slug } = useParams();
  const [data, setData] = useState<{ job: Job; similar: Job[] } | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => { setData(null); setMissing(false); api.getJob(slug!).then(setData).catch(() => setMissing(true)); }, [slug]);
  useTitle(data?.job.title ?? "Ponuka");
  if (missing) return <div className="page"><div className="wrap"><h1>Ponuka sa nenašla</h1><p>Možno už nie je aktuálna.</p><Link className="btn" to="/prace">Späť na ponuky</Link></div></div>;
  if (!data) return <div className="page"><div className="wrap">Načítavam…</div></div>;
  const { job, similar } = data;
  const wd = `/strazca?${new URLSearchParams({ tags: job.professionLabel.toLowerCase(), city: job.location.city })}`;
  return (
    <>
      <section className="dhero on-dark">
        <div className="ph" style={{ backgroundImage: `url(${photoUrl(job.photo.url)})` }} />
        <div className="wrap">
          <Link to="/prace" style={{ opacity: .8, fontWeight: 700 }}>← Všetky ponuky</Link>
          <div><span className="eyebrow">Zákazka v Nemecku, {job.location.city} · {job.ref}</span></div>
          <h1>{job.title}</h1>
          <div className="chips">{job.tags.slice(0, 8).map((t) => <Link key={t} to={`/prace?tags=${encodeURIComponent(t)}`} className="chip">{t}</Link>)}</div>
        </div>
      </section>
      <div className="wrap dlayout">
        <div>
          <div className="panel">
            <h3>Podmienky</h3>
            <div className="facts">
              {job.rates.map((r) => <div key={r.role}><span>{job.rates.length > 1 ? r.role : "Odmena"}</span><b>{rateText(r)}</b></div>)}
              <div><span>Spolupráca</span><b>{CONTRACT_LABELS[job.contractType]}</b></div>
              <div><span>Rozsah</span><b>{hoursText(job)}</b></div>
              <div><span>Počet miest</span><b>{job.positions}</b></div>
              <div><span>Začiatok</span><b>{job.duration.start ? fmtDate(job.duration.start) : "priebežne"}</b></div>
            </div>
            <h3 style={{ margin: "26px 0 10px", fontSize: 15 }}>Trvanie: {DURATION_LABELS[job.duration.type]}</h3>
            <DurationVisual d={job.duration} hours={job.hoursPerWeek} large />
          </div>
          <div className="panel"><h3>O ponuke</h3><p>{job.description}</p></div>
          <div className="panel" style={{ display: "grid", gap: 26, gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))" }}>
            <div><h3>Čo potrebujete</h3><ul className="ck">{job.requirements.map((r) => <li key={r}>{r}</li>)}{job.languages.map((l) => <li key={l.lang}>{l.lang === "DE" ? "Nemčina" : "Angličtina"} {l.level}</li>)}</ul></div>
            <div><h3>Ponúkame</h3><ul className="ck">{job.offers.map((r) => <li key={r}>{r}</li>)}</ul></div>
          </div>
          <div className="panel"><h3>Miesto: {job.location.city}, {job.location.region}</h3><JobMap job={job} /><p style={{ fontSize: 13, color: "var(--mute)", marginBottom: 0 }}>Presnú adresu pracoviska dostaneš pri dohode s náborárom.</p></div>
          <div className="panel" style={{ background: "var(--bg)" }}>
            <h3>Nechceš zmeškať podobné ponuky?</h3>
            <Link className="btn" to={wd}>🔔 Nastaviť strážcu: {job.professionLabel}, {job.location.city}</Link>
          </div>
          {similar.length > 0 && <><h3 style={{ margin: "34px 0 16px", fontSize: 24, textTransform: "uppercase" }}>Podobné ponuky</h3><div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))" }}>{similar.map((j) => <JobCard key={j.id} job={j} />)}</div></>}
        </div>
        <aside className="stick apply">
          <div className="panel">
            <h3>Mám záujem</h3>
            <div className="callbox">
              <span style={{ opacity: .7, fontSize: 13 }}>Zavolaj a uveď kód ponuky <b style={{ display: "inline", fontSize: "inherit" }}>{job.ref}</b></span>
              <b>{job.recruiter.phone}</b>
              <div className="row"><a className="btn sm" href={telHref(job.recruiter.phone)}>Zavolať</a>{job.recruiter.whatsapp && <a className="btn sm ghost" href={waHref(job.recruiter.phone, `Dobrý deň, mám záujem o ponuku ${job.ref} ${job.title}.`)}>WhatsApp</a>}</div>
            </div>
            <div className="or">ALEBO PRIHLÁSIŤ ONLINE</div>
            <ApplyForm job={job} />
          </div>
        </aside>
      </div>
    </>
  );
}
