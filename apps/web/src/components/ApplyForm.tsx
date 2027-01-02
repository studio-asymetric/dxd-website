import { useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { DocumentKind, Job } from "@dxd/contract";
import { DOCUMENT_LABELS, JOB_DOCUMENTS } from "@dxd/contract";
import { api } from "../lib/api";
import { trackApplication } from "../lib/consent";
import { MAX_FILE, MAX_TOTAL, toBase64 } from "../lib/files";
import { useCached } from "../lib/useCached";
import { DocumentField } from "./DocumentField";

const OTHER = "Iná profesia";

/** The long form is replaced by one line, which would otherwise end up above the screen on a phone. */
const showResult = (el: HTMLElement | null) => el?.scrollIntoView({ block: "center" });

/** One form for both ways in: with `job` it applies for that job (profession filled in, papers required), without it for work in a profession. */
export function ApplyForm({ job }: { job?: Job }) {
  const uid = useId(); // a job page shows two of these forms
  const meta = useCached("meta", api.meta).data;
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [docs, setDocs] = useState<Partial<Record<DocumentKind, File[]>>>({});
  const [missing, setMissing] = useState(false);
  const [profession, setProfession] = useState(job?.professionLabel ?? "");
  const hp = useRef<HTMLInputElement>(null);
  const labels = meta?.allProfessions.map((p) => p.label) ?? [];
  const options = [...(job && !labels.includes(job.professionLabel) ? [job.professionLabel] : []), ...labels, OTHER];
  const needed = job ? JOB_DOCUMENTS : [];
  const asked: DocumentKind[] = job ? JOB_DOCUMENTS : ["cv"];
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (hp.current?.value) return;
    const form = e.currentTarget;
    const d = new FormData(form);
    setErr("");
    if (needed.some((k) => !docs[k]?.length)) {
      setMissing(true);
      requestAnimationFrame(() => form.querySelector(".doc.bad")?.scrollIntoView({ block: "center" }));
      return;
    }
    const files = asked.flatMap((kind) => (docs[kind] ?? []).map((file) => ({ kind, file })));
    const big = files.find((f) => f.file.size > MAX_FILE);
    if (big) return setErr(`Súbor ${big.file.name} je príliš veľký (najviac 10 MB). Skús dokument odfotiť.`);
    if (files.reduce((n, f) => n + f.file.size, 0) > MAX_TOTAL) return setErr("Prílohy sú spolu príliš veľké (najviac 20 MB). Skús ich odfotiť alebo poslať menšie súbory.");
    setBusy(true);
    try {
      const documents = await Promise.all(files.map(async ({ kind, file }) => ({ kind, fileName: file.name, base64: await toBase64(file) })));
      await api.submitApplication({ jobId: job?.id, name: String(d.get("name")), phone: String(d.get("phone")), ico: job && String(d.get("ico")).replace(/\s/g, ""), profession, documents, gdpr: d.get("gdpr") === "on" });
      trackApplication();
      setDone(true);
    } catch (x) {
      // The API explains a refusal in a Slovak sentence. A lost connection or a server fault has only a technical message.
      const m = (x as Error).message;
      setErr(x instanceof TypeError || !m || m.startsWith("HTTP ") ? "Prihlášku sa nepodarilo odoslať. Skús to znova alebo nám zavolaj." : m);
    } finally { setBusy(false); }
  };
  if (done) return <div className="msg" role="status" ref={showResult}>{job ? "Ďakujeme! Prihlášku sme prijali, náborár sa ti ozve do 24 hodín." : "Ďakujeme! Prihlášku sme prijali. Ozveme sa, keď budeme mať vhodnú zákazku."}</div>;
  return (
    <form className="form" onSubmit={submit}>
      <input ref={hp} className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <div className="fld"><label htmlFor={`${uid}prof`}>Profesia</label>
        <select id={`${uid}prof`} required value={profession} onChange={(e) => setProfession(e.target.value)}>
          <option value="" disabled>Vyber profesiu</option>
          {options.map((l) => <option key={l}>{l}</option>)}
        </select>
      </div>
      <div className="fld"><label htmlFor={`${uid}name`}>Meno a priezvisko</label><input id={`${uid}name`} name="name" autoComplete="name" required /></div>
      <div className="fld"><label htmlFor={`${uid}phone`}>Telefón</label><input id={`${uid}phone`} name="phone" type="tel" autoComplete="tel" required /></div>
      {job && <div className="fld"><label htmlFor={`${uid}ico`}>IČO</label>
        <input id={`${uid}ico`} name="ico" inputMode="numeric" autoComplete="off" required pattern="\s*(\d\s*){6,8}"
          onInvalid={(e) => e.currentTarget.setCustomValidity("Zadaj IČO, 6 až 8 číslic.")} onInput={(e) => e.currentTarget.setCustomValidity("")} /></div>}
      {asked.map((kind) => (
        <DocumentField key={kind} word={kind === "cv"} hint={kind === "cv" ? "PDF, Word alebo fotka" : "PDF alebo fotka"}
          label={`${DOCUMENT_LABELS[kind]}${needed.includes(kind) ? "" : " (nepovinné)"}`}
          files={docs[kind] ?? []} onChange={(f) => setDocs((cur) => ({ ...cur, [kind]: f }))}
          error={missing && needed.includes(kind) && !docs[kind]?.length ? "Prilož tento dokument." : undefined} />
      ))}
      <label className="check"><input type="checkbox" name="gdpr" required /><span>{job ? "Beriem na vedomie, ako DXD spracúva moje osobné údaje" : "Súhlasím, aby DXD spracúvalo moje osobné údaje a ozvalo sa mi s vhodnou zákazkou"} (<Link to="/gdpr" target="_blank">ochrana údajov</Link>)</span></label>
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

/** Section with the general form, for people who did not find their job: homepage and the end of every job page. */
export function GeneralApply() {
  return (
    <section className="sec alt" id="praca">
      <div className="wrap general">
        <div><h2>Nenašiel si svoju ponuku?</h2><p className="lead">Prihlás sa podľa profesie, aj keď pre ňu teraz ponuku nemáme. Ozveme sa, keď budeme mať vhodnú zákazku.</p></div>
        <ApplyBox title="Hľadám prácu" />
      </div>
    </section>
  );
}
