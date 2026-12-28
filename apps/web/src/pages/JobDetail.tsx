import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { Job } from "@dxd/contract";
import { CONTRACT_LABELS, DURATION_LABELS } from "@dxd/contract";
import { api } from "../lib/api";
import { fmtDate, hoursText, photoUrl, telHref, unitLabel, useTitle, waHref } from "../lib/format";
import { useCached } from "../lib/useCached";
import { DurationVisual } from "../components/Duration";
import { JobMap } from "../components/Map";
import { JobCard } from "../components/JobCard";
import { Title } from "../components/Title";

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
        jobId: job.id, name: String(d.get("name")), phone: String(d.get("phone")), profession: job.professionLabel,
        cvFileName: file?.name, cvBase64, gdpr: d.get("gdpr") === "on",
      });
      setDone(true);
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  if (done) return <div className="msg">Ďakujeme! Prihlášku sme prijali, náborár sa ti ozve do 24 hodín.</div>;
  return (
    <form className="form" onSubmit={submit}>
      <input ref={hp} className="hp" name="website" tabIndex={-1} autoComplete="off" />
      <div className="fld"><label htmlFor="ap-name">Meno a priezvisko</label><input id="ap-name" name="name" autoComplete="name" required /></div>
      <div className="fld"><label htmlFor="ap-phone">Telefón</label><input id="ap-phone" name="phone" type="tel" autoComplete="tel" required /></div>
      <div className="fld">
        <span className="lb" id="ap-cv">Životopis (nepovinné)</span>
        {/* The native file button shows the browser's language, so the input is hidden behind our own label. */}
        <label className="filepick"><input type="file" accept=".pdf,.doc,.docx" aria-labelledby="ap-cv ap-cvname" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /><b>Vybrať súbor</b><span id="ap-cvname">{file?.name ?? "PDF alebo Word"}</span></label>
      </div>
      <label className="check"><input type="checkbox" name="gdpr" required /><span>Súhlasím so spracovaním osobných údajov (<Link to="/gdpr" target="_blank">GDPR</Link>)</span></label>
      {err && <div className="msg err" role="alert">{err}</div>}
      <button className="btn big" disabled={busy}>{busy ? "Odosielam…" : "Odoslať prihlášku"}</button>
    </form>
  );
}

export function JobDetail() {
  const { slug } = useParams();
  const { data, failed } = useCached(`job:${slug}`, () => api.getJob(slug!));
  useTitle(data?.job.title ?? "Ponuka");
  if (failed && !data) return <div className="page"><div className="wrap"><h1>Ponuka sa nenašla</h1><p>Možno už nie je aktuálna.</p><Link className="btn" to="/prace">Späť na ponuky</Link></div></div>;
  if (!data) return <div className="page"><div className="wrap">Načítavam…</div></div>;
  const { job, similar } = data;
  const wd = `/strazca?${new URLSearchParams({ tags: job.professionLabel.toLowerCase(), city: job.location.city })}`;
  return (
    <>
      <section className="dhero on-dark">
        <div className="ph" style={{ backgroundImage: `url(${photoUrl(job.photo.url)})` }} />
        <div className="wrap">
          <div><span className="eyebrow">Zákazka v Nemecku, {job.location.city} · {job.ref}</span></div>
          <Title as="h1" text={job.title} />
          <div className="chips">{job.tags.slice(0, 8).map((t) => <Link key={t} to={`/prace?tags=${encodeURIComponent(t)}`} className="chip">{t}</Link>)}</div>
          <button type="button" className="btn light big toform" onClick={() => document.getElementById("prihlaska")?.scrollIntoView()}>Vyplniť prihlášku</button>
        </div>
      </section>
      <div className="wrap dlayout">
        <div className="dmain">
          <section className="jobterms" aria-label="Podmienky">
            <div className="jobpay">
              {job.rates.map((r) => <div key={r.role}><span className="lb">{job.rates.length > 1 ? r.role : "Odmena"}</span><b>{r.amount.toLocaleString("sk-SK")} <small>{unitLabel(r)}</small></b></div>)}
            </div>
            <div className="facts">
              <div><span>Nástup</span><b>{job.duration.start ? fmtDate(job.duration.start) : job.duration.type === "seasonal" ? "sezónne" : "priebežne"}</b></div>
              <div><span>Rozsah</span><b>{hoursText(job)}</b></div>
              <div><span>Spolupráca</span><b>{CONTRACT_LABELS[job.contractType]}</b></div>
              <div><span>Počet miest</span><b>{job.positions}</b></div>
            </div>
            {/* An open-ended start has no timeline to draw; "Nástup: priebežne" above says it all. */}
            {job.duration.type !== "rolling" && <div className="jobdur"><span className="lb">Trvanie: {DURATION_LABELS[job.duration.type]}</span><DurationVisual d={job.duration} hours={job.hoursPerWeek} large /></div>}
          </section>
          <section className="dsec"><h3>O ponuke</h3><p>{job.description}</p></section>
          <section className="dsec cols">
            <div><h3>Čo potrebujete</h3><ul className="ck">{job.requirements.map((r) => <li key={r}>{r}</li>)}{job.languages.map((l) => <li key={l.lang}>{l.lang === "DE" ? "Nemčina" : "Angličtina"} {l.level}</li>)}</ul></div>
            <div><h3>Ponúkame</h3><ul className="ck">{job.offers.map((r) => <li key={r}>{r}</li>)}</ul></div>
          </section>
          <section className="dsec"><h3>Miesto: {job.location.city}</h3><p className="region">{job.location.region}</p><JobMap job={job} /><p className="wdnote">Presnú adresu pracoviska dostaneš pri dohode s náborárom.</p></section>
        </div>
        <aside id="prihlaska" className="stick apply">
          <div className="applybox">
            <div className="applyhd"><h3>Mám záujem</h3><p>Nechaj nám číslo, náborár ti zavolá a dohodne s tebou zvyšok.</p></div>
            <ApplyForm job={job} />
            <div className="or">ALEBO ZAVOLAJ</div>
            <div className="callalt">
              <a href={telHref(job.recruiter.phone)}>{job.recruiter.phone}</a>
              {job.recruiter.whatsapp && <a href={waHref(job.recruiter.phone, `Dobrý deň, mám záujem o ponuku ${job.ref} ${job.title}.`)}>WhatsApp</a>}
              <span>Uveď kód ponuky {job.ref}</span>
            </div>
          </div>
        </aside>
        <div className="drest">
          <div className="panel wdpanel">
            <h3>Nechceš zmeškať podobné ponuky?</h3>
            <p className="wdlead">Strážca ti pošle e-mail, keď pribudne nová ponuka: <b>{job.professionLabel}, {job.location.city}</b>.</p>
            <ol className="wdsteps">
              <li>Klikni na tlačidlo a zadaj svoj e-mail. Profesiu a mesto sme už vyplnili, môžeš ich zmeniť.</li>
              <li>Otvor e-mail od nás a potvrď strážcu. Až potom začne fungovať.</li>
              <li>Nové ponuky ti prídu hneď, v dennom prehľade alebo oboje. Vyberieš si vo formulári.</li>
            </ol>
            <Link className="btn" to={wd}>🔔 Nastaviť strážcu: {job.professionLabel}, {job.location.city}</Link>
            <p className="wdnote">Strážcu zrušíš kedykoľvek odkazom v e-maile s ponukami.</p>
          </div>
          {similar.length > 0 && <><h3 className="simhd">Podobné ponuky</h3><div className="grid simgrid">{similar.map((j) => <JobCard key={j.id} job={j} />)}</div></>}
        </div>
      </div>
    </>
  );
}
