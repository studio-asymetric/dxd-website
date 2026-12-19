import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { Reference } from "@dxd/contract";
import { photoUrl } from "../lib/format";

const KIND = { during: "Počas pobytu", after: "Po pobyte" } as const;

function ReelCard({ r }: { r: Reference }) {
  const card = useRef<HTMLElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Play the clip (muted) while the card is mostly visible, pause it otherwise.
  useEffect(() => {
    const v = vid.current, c = card.current;
    if (!v || !c || reduce) return;
    const io = new IntersectionObserver(([e]) => { if (e.intersectionRatio >= 0.6) v.play().catch(() => {}); else v.pause(); }, { threshold: [0, 0.6, 1] });
    io.observe(c);
    return () => io.disconnect();
  }, [reduce]);

  const toggle = () => { const v = vid.current; if (!v) return; if (v.paused) v.play().catch(() => {}); else v.pause(); };
  return (
    <article className="reel" ref={card}>
      <div className="rmedia" style={{ backgroundImage: `url(${photoUrl(r.posterUrl)})` }}>
        {r.videoUrl && (
          <video ref={vid} src={photoUrl(r.videoUrl)} poster={photoUrl(r.posterUrl)} muted={muted} loop playsInline preload="metadata"
            onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onClick={toggle} aria-label={`Video: ${r.workerName}`} />
        )}
        <span className={`rkind ${r.kind}`}>{KIND[r.kind]}</span>
        {r.videoUrl && <>
          {!playing && <button className="rplay" onClick={toggle} aria-label="Prehrať">▶</button>}
          <button className="rmute" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Zapnúť zvuk" : "Vypnúť zvuk"}>{muted ? "Zvuk vyp." : "Zvuk zap."}</button>
        </>}
        <div className="rinfo">
          <p>„{r.quote}“</p>
          <b>{r.workerName}</b>
          <span>{r.profession} · {r.city}</span>
          <span className="rstay">{r.stay}</span>
          {r.jobSlug && <Link to={`/prace/${r.jobSlug}`}>Pozrieť ponuku →</Link>}
        </div>
      </div>
    </article>
  );
}

export function ReferenceReel({ items }: { items: Reference[] }) {
  const row = useRef<HTMLDivElement>(null);
  const step = (dir: 1 | -1) => row.current?.scrollBy({ left: dir * Math.max(280, row.current.clientWidth * 0.7), behavior: "smooth" });
  return (
    <div className="reelwrap">
      <div className="reels" ref={row} tabIndex={0} aria-label="Referencie, videá pracovníkov">
        {items.map((r) => <ReelCard key={r.id} r={r} />)}
      </div>
      <button className="rnav prev" onClick={() => step(-1)} aria-label="Späť">←</button>
      <button className="rnav next" onClick={() => step(1)} aria-label="Ďalej">→</button>
    </div>
  );
}
