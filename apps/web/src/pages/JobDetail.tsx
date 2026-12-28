import { Link, useParams } from "react-router-dom";
import { CONTRACT_LABELS, FEATURES } from "@dxd/contract";
import { api } from "../lib/api";
import { fmtDate, hoursText, lengthParts, photoUrl, telHref, unitLabel, useTitle, waHref } from "../lib/format";
import { useCached } from "../lib/useCached";
import { ApplyForm, GeneralApply } from "../components/ApplyForm";
import { DurationVisual } from "../components/Duration";
import { JobMap } from "../components/Map";
import { JobCard } from "../components/JobCard";
import { Title } from "../components/Title";

export function JobDetail() {
  const { slug } = useParams();
  const { data, failed } = useCached(`job:${slug}`, () => api.getJob(slug!));
  useTitle(data?.job.title ?? "Ponuka");
  if (failed && !data) return <div className="page"><div className="wrap"><h1>Ponuka sa nenašla</h1><p>Možno už nie je aktuálna.</p><Link className="btn" to="/prace">Späť na ponuky</Link></div></div>;
  if (!data) return <div className="page"><div className="wrap">Načítavam…</div></div>;
  const { job, similar } = data;
  const { length, dates } = lengthParts(job.duration);
  const wd = `/strazca?${new URLSearchParams({ tags: job.professionLabel.toLowerCase(), city: job.location.city })}`;
  return (
    <>
      <section className="dhero on-dark">
        <div className="ph" style={{ backgroundImage: `url(${photoUrl(job.photo.url)})` }} />
        <div className="wrap">
          <Title as="h1" text={job.title} />
          <div className="chips">
            <Link to={`/prace?profession=${encodeURIComponent(job.profession)}`} className="chip">{job.professionLabel}</Link>
            <Link to={`/prace?city=${encodeURIComponent(job.location.city)}`} className="chip">{job.location.city}</Link>
          </div>
        </div>
      </section>
      {/* Phones and tablets only: on wide screens the form itself is beside the text. */}
      <div className="wrap toform"><button type="button" className="btn big" onClick={() => document.getElementById("prihlaska")?.scrollIntoView()}>Vyplniť prihlášku</button></div>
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
            {job.duration.type !== "rolling" && <div className="jobdur"><span className="lb">Trvanie</span><p><b>{length}</b>{dates && <span>{dates}</span>}</p><DurationVisual d={job.duration} hours={job.hoursPerWeek} /></div>}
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
            <div className="applyhd"><h3>Vyplň prihlášku</h3><p>Prilož životopis, A1 a živnosť, stačí aj fotka. Náborár ti potom zavolá.</p></div>
            <ApplyForm key={job.id} job={job} />
            <div className="or">ALEBO ZAVOLAJ</div>
            <div className="callalt">
              <a href={telHref(job.recruiter.phone)}>{job.recruiter.phone}</a>
              {job.recruiter.whatsapp && <a href={waHref(job.recruiter.phone, `Dobrý deň, mám záujem o ponuku ${job.title}, ${job.location.city}.`)}>WhatsApp</a>}
            </div>
          </div>
        </aside>
        <div className="drest">
          {FEATURES.watchdog && <div className="panel wdpanel">
            <h3>Nechceš zmeškať podobné ponuky?</h3>
            <p className="wdlead">Strážca ti pošle e-mail, keď pribudne nová ponuka: <b>{job.professionLabel}, {job.location.city}</b>.</p>
            <ol className="wdsteps">
              <li>Klikni na tlačidlo a zadaj svoj e-mail. Profesiu a mesto sme už vyplnili, môžeš ich zmeniť.</li>
              <li>Otvor e-mail od nás a potvrď strážcu. Až potom začne fungovať.</li>
              <li>Nové ponuky ti prídu hneď, v dennom prehľade alebo oboje. Vyberieš si vo formulári.</li>
            </ol>
            <Link className="btn" to={wd}>🔔 Nastaviť strážcu: {job.professionLabel}, {job.location.city}</Link>
            <p className="wdnote">Strážcu zrušíš kedykoľvek odkazom v e-maile s ponukami.</p>
          </div>}
          {similar.length > 0 && <><h3 className="simhd">Podobné ponuky</h3><div className="grid simgrid">{similar.map((j) => <JobCard key={j.id} job={j} />)}</div></>}
        </div>
      </div>
      <GeneralApply />
    </>
  );
}
