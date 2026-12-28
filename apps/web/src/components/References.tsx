import { useEffect, useRef, useState } from "react";
import type { ProjectReference, Reference, ReviewReference } from "@dxd/contract";
import { photoUrl } from "../lib/format";

function ReviewVideo({ src, poster, label }: { src: string; poster?: string; label: string }) {
  const vid = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  // Play the clip (muted) while it is mostly visible, pause it otherwise.
  useEffect(() => {
    const v = vid.current;
    if (!v || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => { if (e.intersectionRatio >= 0.6) v.play().catch(() => {}); else v.pause(); }, { threshold: [0, 0.6, 1] });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  const toggle = () => { const v = vid.current; if (!v) return; if (v.paused) v.play().catch(() => {}); else v.pause(); };
  return (
    <div className="rmedia">
      <video ref={vid} src={photoUrl(src)} poster={poster && photoUrl(poster)} muted={muted} loop playsInline preload="metadata"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onClick={toggle} aria-label={label} />
      {!playing && <button className="rplay" onClick={toggle} aria-label="Prehrať">▶</button>}
      <button className="rmute" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Zapnúť zvuk" : "Vypnúť zvuk"}>{muted ? "Zvuk vyp." : "Zvuk zap."}</button>
    </div>
  );
}

const Photo = ({ url }: { url: string }) => <div className="ph" style={{ backgroundImage: `url(${photoUrl(url)})` }} />;
const Sample = () => <span className="sample">Ukážka</span>;

/** Reading order by size: what the person said, their profession, then the name. */
const ReviewCard = ({ r }: { r: ReviewReference }) => (
  <figure className="review" style={{ margin: 0 }}>
    {r.videoUrl ? <ReviewVideo src={r.videoUrl} poster={r.photoUrl} label={`Video: ${r.profession}`} /> : r.photoUrl && <Photo url={r.photoUrl} />}
    {r.sample && <Sample />}
    <blockquote>„{r.quote}“</blockquote>
    <figcaption><b>{r.profession}</b><span>{r.workerName}</span>{r.source && <div><a href={r.source.url} target="_blank" rel="noreferrer">Recenzia na {r.source.name}</a></div>}</figcaption>
  </figure>
);

const ProjectCard = ({ p }: { p: ProjectReference }) => (
  <article className="project">
    {p.photoUrl && <Photo url={p.photoUrl} />}
    {p.sample && <Sample />}
    <div><h4>{p.title}</h4><p>{p.description}</p><span>{p.profession}, {p.city}</span>
      {!!p.details?.length && <details><summary>Viac o zákazke</summary><ul>{p.details.map((d) => <li key={d}>{d}</li>)}</ul></details>}
    </div>
  </article>
);

export function References({ items }: { items: Reference[] }) {
  const reviews = items.filter((r) => r.kind === "review");
  const projects = items.filter((r) => r.kind === "project");
  return (
    <>
      {reviews.length > 0 && <><h3 className="refhd">Čo hovoria o spolupráci</h3><div className="refrow" tabIndex={0} role="group" aria-label="Hodnotenia spolupráce">{reviews.map((r) => <ReviewCard key={r.id} r={r} />)}</div></>}
      {projects.length > 0 && <><h3 className="refhd">Realizované zákazky</h3><div className="refrow four" tabIndex={0} role="group" aria-label="Realizované zákazky">{projects.map((p) => <ProjectCard key={p.id} p={p} />)}</div></>}
    </>
  );
}
