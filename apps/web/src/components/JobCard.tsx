import { Link } from "react-router-dom";
import type { Job } from "@dxd/contract";
import { CONTRACT_LABELS } from "@dxd/contract";
import { hoursText, photoUrl, rateText, topRate } from "../lib/format";
import { DurationVisual } from "./Duration";
import { Title } from "./Title";

export function JobCard({ job }: { job: Job }) {
  const multi = job.rates.length > 1;
  return (
    <Link to={`/prace/${job.slug}`} className="jc">
      <div className="ph" style={{ backgroundImage: `url(${photoUrl(job.photo.url)})` }}>
        {job.featured && <span className="badge">TOP</span>}
        <div className="wedge"><b>Práca v<br />Nemecku</b></div>
      </div>
      <div className="bd">
        <div className="loc">Zákazka v Nemecku, {job.location.city}</div>
        <Title as="h3" text={job.title} />
        {multi ? (
          <div>{job.rates.map((r) => <div key={r.role} className="pay2"><span>{r.role}</span><b>{rateText(r)}</b></div>)}</div>
        ) : (
          <div className="pay">{topRate(job).amount.toLocaleString("sk-SK")} €<small>{topRate(job).unit === "hour" ? "/hod." : "/mesiac"} · {CONTRACT_LABELS[job.contractType].toLowerCase()}</small></div>
        )}
        <DurationVisual d={job.duration} hours={job.hoursPerWeek} />
        <div className="terms">
          <div><span>Začiatok</span><b>{job.duration.start ? new Date(job.duration.start).toLocaleDateString("sk-SK", { day: "numeric", month: "numeric" }) : "priebežne"}</b></div>
          <div><span>Rozsah</span><b>{hoursText(job)}</b></div>
          <div><span>Miest</span><b>{job.positions}</b></div>
        </div>
      </div>
      <div className="low">
        <span className="eyebrow">Čo potrebujete</span>
        <ul>{job.requirements.slice(0, 3).map((r) => <li key={r}>{r}</li>)}</ul>
      </div>
    </Link>
  );
}
