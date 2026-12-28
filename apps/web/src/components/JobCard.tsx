import { Link } from "react-router-dom";
import type { Job } from "@dxd/contract";
import { CONTRACT_LABELS } from "@dxd/contract";
import { hoursText, lengthText, photoUrl, rateText, startText, topRate, unitLabel } from "../lib/format";
import { DurationVisual } from "./Duration";
import { Title } from "./Title";

/** Only what a person needs to pick a job; everything else is on the detail page. */
export function JobCard({ job }: { job: Job }) {
  const to = `/prace/${job.slug}`;
  return (
    <article className="jc">
      <div className="ph" style={{ backgroundImage: `url(${photoUrl(job.photo.url)})` }}>
        {job.featured && <span className="badge">TOP</span>}
        <div className="wedge" />
        <span className={`city ${job.location.city.length > 14 ? "long" : ""}`}>{job.location.city}</span>
      </div>
      <div className="bd">
        <Title as="h3" text={job.title} to={to} />
        {job.rates.length > 1 ? (
          <div>{job.rates.map((r) => <div key={r.role} className="pay2"><span>{r.role}</span><b>{rateText(r)}</b></div>)}</div>
        ) : (
          <div className="pay">{topRate(job).amount.toLocaleString("sk-SK")}<small>{unitLabel(topRate(job))}</small></div>
        )}
        <div className="terms">
          <div><span>Nástup</span><b>{startText(job.duration)}</b></div>
          {job.duration.type !== "rolling" && <div><span>Trvanie</span><b>{lengthText(job.duration)}</b></div>}
          {job.duration.type === "fixed" && <DurationVisual d={job.duration} hours={job.hoursPerWeek} bare />}
        </div>
        <div className="terms">
          <div><span>Rozsah</span><b>{hoursText(job)}</b></div>
          <div><span>Spolupráca</span><b>{CONTRACT_LABELS[job.contractType]}</b></div>
        </div>
        <Link className="btn big" to={`${to}#prihlaska`} aria-label={`Vyplniť prihlášku: ${job.title}, ${job.location.city}`}>Vyplniť prihlášku</Link>
      </div>
    </article>
  );
}
