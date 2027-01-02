import { useId, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { MAX_INQUIRY_POSITIONS, type InquiryInput } from "@dxd/contract";
import { useSite } from "../components/Layout";
import { api } from "../lib/api";
import { telHref, useTitle } from "../lib/format";

interface Position { key: number; role: string; count: string; rate: string }
const empty = (key: number): Position => ({ key, role: "", count: "1", rate: "" });
const showResult = (el: HTMLElement | null) => el?.scrollIntoView({ block: "center" });
const checkRate = (el: HTMLInputElement) => {
  const v = el.value.trim(), n = Number(v.replace(",", "."));
  el.setCustomValidity(!v || (/^\d{1,3}([.,]\d{1,2})?$/.test(v) && n >= 0.01 && n <= 500) ? "" : "Bitte nur den Betrag in Euro angeben, z. B. 32,50 (höchstens 500).");
};

/** Enquiry of a German company, with the same fields as on the old dxdgroup.eu/unternehmen. */
export function Inquiry() {
  useTitle("Personal anfragen");
  const uid = useId(), site = useSite();
  const nextKey = useRef(2), hp = useRef<HTMLInputElement>(null);
  const [positions, setPositions] = useState([empty(1)]);
  const [asap, setAsap] = useState(false);
  const [unit, setUnit] = useState<InquiryInput["durationUnit"]>("months");
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [done, setDone] = useState(false);
  const phone = site?.phoneDe ?? "+49 179 156 1816";
  const change = (key: number, patch: Partial<Position>) => setPositions((all) => all.map((p) => (p.key === key ? { ...p, ...patch } : p)));

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (hp.current?.value) return;
    const d = new FormData(e.currentTarget), v = (k: string) => String(d.get(k) ?? "").trim();
    setErr(""); setBusy(true);
    try {
      await api.submitInquiry({
        positions: positions.map((p) => ({ role: p.role.trim(), count: Number(p.count), rate: p.rate.trim() })),
        location: v("location"), startAsap: asap, start: asap ? "" : v("start"), durationUnit: unit, durationValue: unit === "open" ? "" : v("durationValue"),
        payment: v("payment") as InquiryInput["payment"], company: v("company"), contact: v("contact"), email: v("email"), phone: v("phone"), notes: v("notes"), consent: d.get("consent") === "on",
      });
      setDone(true);
    } catch (x) {
      // Refused input comes back as a German sentence. Anything else has only a technical or Slovak message.
      const m = (x as Error).message;
      setErr(/^(Bitte|Von|Die) /.test(m) ? m : "Die Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es erneut oder rufen Sie uns an.");
    } finally { setBusy(false); }
  };

  if (done) return (
    <div className="page"><div className="wrap"><h1>Vielen Dank!</h1>
      <div className="msg" role="status" ref={showResult} style={{ maxWidth: 720 }}>Wir haben Ihre Anfrage erhalten und melden uns schnellstmöglich bei Ihnen.</div>
      <p><Link to="/de" className="btn">Zur Startseite</Link></p></div></div>
  );
  return (
    <div className="page"><div className="wrap inquiry">
      <h1>Personal anfragen</h1>
      <p className="lead">Teilen Sie uns mit, welche Fachkräfte Sie benötigen. Wir melden uns schnellstmöglich bei Ihnen. Lieber telefonisch? <a href={telHref(phone)}>{phone}</a></p>
      <form className="form" onSubmit={submit}>
        <input ref={hp} className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />

        <h2>Gesuchte Fachkräfte</h2>
        {positions.map((p, i) => (
          <fieldset className="position" key={p.key}>
            <legend>Position {i + 1}</legend>
            <div className="fld wide"><label htmlFor={`${uid}role${p.key}`}>Beruf / Tätigkeit</label>
              <input id={`${uid}role${p.key}`} value={p.role} onChange={(e) => change(p.key, { role: e.target.value })} maxLength={80} placeholder="z. B. Elektriker" required /></div>
            <div className="fld"><label htmlFor={`${uid}count${p.key}`}>Anzahl</label>
              <input id={`${uid}count${p.key}`} type="number" inputMode="numeric" min={1} max={200} value={p.count} onChange={(e) => change(p.key, { count: e.target.value })} required /></div>
            <div className="fld"><label htmlFor={`${uid}rate${p.key}`}>Stundensatz in € netto</label>
              <input id={`${uid}rate${p.key}`} inputMode="decimal" value={p.rate} onChange={(e) => { checkRate(e.target); change(p.key, { rate: e.target.value }); }} placeholder="z. B. 32,50" required /></div>
            {positions.length > 1 && <button type="button" className="linkbtn" onClick={() => setPositions(positions.filter((x) => x !== p))} aria-label={`Position ${i + 1} entfernen`}>Entfernen</button>}
          </fieldset>
        ))}
        {positions.length < MAX_INQUIRY_POSITIONS && <button type="button" className="linkbtn" onClick={() => setPositions([...positions, empty(nextKey.current++)])}>+ Weitere Position</button>}

        <h2>Einsatz</h2>
        <div className="two">
          <div className="fld"><label htmlFor={`${uid}loc`}>Einsatzort</label><input id={`${uid}loc`} name="location" maxLength={140} placeholder="z. B. München, Bayern" required /></div>
          <div className="fld"><label htmlFor={`${uid}start`}>Einsatzbeginn</label><input id={`${uid}start`} name="start" type="date" disabled={asap} required={!asap} />
            <span className="check"><input id={`${uid}asap`} type="checkbox" checked={asap} onChange={(e) => setAsap(e.target.checked)} /><label htmlFor={`${uid}asap`}>So schnell wie möglich</label></span></div>
          <div className="fld"><label htmlFor={`${uid}dur`}>Einsatzdauer</label>
            <div className="pair"><input id={`${uid}dur`} name="durationValue" type="number" inputMode="numeric" min={1} max={104} disabled={unit === "open"} required={unit !== "open"} />
              <select aria-label="Einheit der Einsatzdauer" value={unit} onChange={(e) => setUnit(e.target.value as typeof unit)}><option value="months">Monate</option><option value="weeks">Wochen</option><option value="open">Unbefristet</option></select></div></div>
          <div className="fld"><label htmlFor={`${uid}pay`}>Zahlungsziel</label>
            <select id={`${uid}pay`} name="payment" defaultValue="0"><option value="0">Sofort</option>{["7", "14", "30", "45", "60"].map((n) => <option key={n} value={n}>{n} Tage</option>)}</select></div>
        </div>

        <h2>Ihr Unternehmen</h2>
        <div className="two">
          <div className="fld"><label htmlFor={`${uid}company`}>Firmenname</label><input id={`${uid}company`} name="company" maxLength={200} autoComplete="organization" required /></div>
          <div className="fld"><label htmlFor={`${uid}contact`}>Ansprechpartner</label><input id={`${uid}contact`} name="contact" maxLength={120} autoComplete="name" required /></div>
          <div className="fld"><label htmlFor={`${uid}email`}>E-Mail</label><input id={`${uid}email`} name="email" type="email" maxLength={160} autoComplete="email" required /></div>
          <div className="fld"><label htmlFor={`${uid}phone`}>Telefon</label><input id={`${uid}phone`} name="phone" type="tel" maxLength={40} autoComplete="tel" required /></div>
        </div>
        <div className="fld"><label htmlFor={`${uid}notes`}>Anmerkungen (optional)</label><textarea id={`${uid}notes`} name="notes" rows={4} maxLength={2000} /></div>
        <label className="check"><input type="checkbox" name="consent" required /><span>Ich bin einverstanden, dass meine Angaben zur Bearbeitung dieser Anfrage gespeichert und verwendet werden (<Link to="/datenschutz" target="_blank">Datenschutz</Link>).</span></label>
        {err && <div className="msg err" role="alert">{err}</div>}
        <button className="btn big" disabled={busy}>{busy ? "Wird gesendet…" : "Anfrage senden"}</button>
      </form>
    </div></div>
  );
}
