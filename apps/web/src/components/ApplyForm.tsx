import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { Job } from "@dxd/contract";
import { api } from "../lib/api";
import { useCached } from "../lib/useCached";

const OTHER = "Iná profesia";

/** One form for both ways in: with `job` it applies for that job (profession filled in), without it for work in a profession. */
export function ApplyForm({ job }: { job?: Job }) {
  const meta = useCached("meta", api.meta).data;
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [profession, setProfession] = useState(job?.professionLabel ?? "");
  const hp = useRef<HTMLInputElement>(null);
  const labels = meta?.allProfessions.map((p) => p.label) ?? [];
  const options = [...(job && !labels.includes(job.professionLabel) ? [job.professionLabel] : []), ...labels, OTHER];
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
        jobId: job?.id, name: String(d.get("name")), phone: String(d.get("phone")), profession,
        cvFileName: file?.name, cvBase64, gdpr: d.get("gdpr") === "on",
      });
      setDone(true);
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  if (done) return <div className="msg" role="status">{job ? "Ďakujeme! Prihlášku sme prijali, náborár sa ti ozve do 24 hodín." : "Ďakujeme! Prihlášku sme prijali. Ozveme sa, keď budeme mať vhodnú zákazku."}</div>;
  return (
    <form className="form" onSubmit={submit}>
      <input ref={hp} className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <div className="fld"><label htmlFor="ap-prof">Profesia</label>
        <select id="ap-prof" required value={profession} onChange={(e) => setProfession(e.target.value)}>
          <option value="" disabled>Vyber profesiu</option>
          {options.map((l) => <option key={l}>{l}</option>)}
        </select>
      </div>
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

/** The general form in its blue frame, for the homepage and the contact page. */
export function ApplyBox({ title, text }: { title: string; text?: string }) {
  return (
    <div className="apply applybox">
      <div className="applyhd"><h3>{title}</h3>{text && <p>{text}</p>}</div>
      <ApplyForm />
    </div>
  );
}
