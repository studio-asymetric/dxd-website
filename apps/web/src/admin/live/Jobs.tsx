import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { ContractType, DurationType, Job } from "@dxd/contract";
import { CONTRACT_LABELS, DURATION_LABELS } from "@dxd/contract";
import type { Catalog, JobInput } from "@dxd/contract/admin";
import { fmtDate, rateText, topRate } from "../../lib/format";
import { act, live, useLoad } from "./api";
import { Head, Loading } from "./LiveAdmin";
import { PhotoField } from "./PhotoField";

const STATUS: Record<Job["status"], string> = { pending: "skrytá", approved: "na webe", rejected: "zamietnutá", expired: "skončila" };
const toInput = ({ photo, ...j }: Job): JobInput => ({
  title: j.title, professionLabel: j.professionLabel, description: j.description, location: j.location, rates: j.rates, contractType: j.contractType,
  duration: j.duration, hoursPerWeek: j.hoursPerWeek, hoursPlus: j.hoursPlus, positions: j.positions, requirements: j.requirements, offers: j.offers,
  languages: j.languages, accommodation: j.accommodation, featured: j.featured, recruiter: j.recruiter, validUntil: j.validUntil,
  photoUrl: photo.url, status: j.status === "approved" || j.status === "expired" ? "approved" : "pending",
});

export function JobList() {
  const { data: jobs, error, reload } = useLoad(live.jobs);
  if (!jobs) return <Loading error={error} />;
  const save = async (j: Job, patch: Partial<JobInput>, done: string) => { if (await act(() => live.saveJob({ ...toInput(j), ...patch }, j.id), done)) void reload(); };
  return <>
    <Head t="Ponuky"><Link className="btn" to="/admin/ponuky/nova">Pridať ponuku</Link></Head>
    {!jobs.length ? <div className="empty">Zatiaľ žiadna ponuka.</div> :
      <div className="tw"><table className="tbl"><thead><tr><th>Ponuka</th><th>Odmena</th><th>Platí do</th><th>Stav</th><th></th></tr></thead><tbody>
        {jobs.map((j) => <tr key={j.id}>
          <td><b>{j.title}</b><br /><small>{j.ref}, {j.location.city}</small></td><td>{rateText(topRate(j))}</td><td>{j.validUntil ? fmtDate(j.validUntil) : "bez konca"}</td>
          <td><span className={`pill ${j.status}`}>{STATUS[j.status]}</span></td>
          <td><div className="acts">
            <Link className="btn sm" to={`/admin/ponuky/${j.id}`}>Upraviť</Link>
            {j.status === "approved" ? <><Link className="btn sm ghost dark" to={`/prace/${j.slug}`} target="_blank">Pozrieť</Link><button className="btn sm ghost dark" onClick={() => save(j, { status: "pending" }, "Ponuka je skrytá")}>Skryť</button></>
              : j.status === "pending" && <button className="btn sm ghost dark" onClick={() => save(j, { status: "approved" }, "Ponuka je na webe")}>Zverejniť</button>}
            <button className="btn sm danger" onClick={async () => { if (confirm(`Vymazať ponuku ${j.title}? Prihlášky na ňu zostanú.`) && await act(() => live.deleteJob(j.id), "Vymazané")) void reload(); }}>Vymazať</button>
          </div></td></tr>)}
      </tbody></table></div>}
  </>;
}

const blank = (c: Catalog, phone: string): JobInput => ({
  title: "", professionLabel: "", description: "", location: { ...c.cities[0], country: "DE" }, rates: [{ role: "", amount: 0, unit: "hour", currency: "EUR" }],
  contractType: "zivnost", duration: { type: "fixed", start: null, end: null }, hoursPerWeek: 50, hoursPlus: false, positions: 1,
  requirements: ["Prax v odbore", "Aktívna živnosť", "Formulár A1"], offers: [], languages: [], accommodation: false, featured: false,
  recruiter: { name: "DXD nábor", phone, whatsapp: true }, photoUrl: c.photos[0], status: "pending",
});

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="fld"><span className="lb">{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

export function JobEditor() {
  const { id } = useParams();
  const nav = useNavigate();
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [j, setJ] = useState<JobInput | null>(null);
  const [text, setText] = useState({ requirements: "", offers: "" });
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => {
    Promise.all([live.catalog(), live.settings(), id ? live.jobs() : []]).then(([c, s, jobs]) => {
      const found = id ? jobs.find((x) => x.id === id) : undefined;
      if (id && !found) throw new Error("Ponuka sa nenašla.");
      const start = found ? toInput(found) : blank(c, s.phoneSk);
      setCatalog(c); setJ(start); setText({ requirements: start.requirements.join("\n"), offers: start.offers.join("\n") });
    }).catch((e: Error) => setErr(e.message));
  }, [id]);
  if (!j || !catalog) return <Loading error={err} />;

  const up = (p: Partial<JobInput>) => setJ({ ...j, ...p });
  const loc = (p: Partial<JobInput["location"]>) => up({ location: { ...j.location, ...p } });
  const dur = (p: Partial<JobInput["duration"]>) => up({ duration: { ...j.duration, ...p } });
  const rate = (i: number, p: Partial<JobInput["rates"][number]>) => up({ rates: j.rates.map((r, k) => (k === i ? { ...r, ...p } : r)) });
  const german = j.languages.find((l) => l.lang === "DE");
  const known = catalog.cities.some((c) => c.city === j.location.city);
  const months = j.duration.seasonMonths ?? [];
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      const status = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") as JobInput["status"];
      // With one rate the label is not shown on the site, so the profession is good enough.
      const rates = j.rates.map((r) => ({ ...r, role: r.role.trim() || j.professionLabel }));
      await live.saveJob({ ...j, rates, status, requirements: lines(text.requirements), offers: lines(text.offers) }, id);
      nav("/admin/ponuky");
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  return <>
    <Head t={id ? "Upraviť ponuku" : "Nová ponuka"} />
    <form className="form" style={{ maxWidth: 780 }} onSubmit={submit}>
      <div className="panel form"><h3>Práca</h3>
        <Field label="Názov"><input value={j.title} onChange={(e) => up({ title: e.target.value })} required maxLength={120} /></Field>
        <Field label="Profesia"><input list="professions" value={j.professionLabel} onChange={(e) => up({ professionLabel: e.target.value })} required /></Field>
        <datalist id="professions">{catalog.professions.map((p) => <option key={p} value={p} />)}</datalist>
        <Field label="Popis"><textarea rows={6} value={j.description} onChange={(e) => up({ description: e.target.value })} required /></Field>
        <Field label="Čo potrebujete" hint="Každá požiadavka na vlastný riadok."><textarea rows={4} value={text.requirements} onChange={(e) => setText({ ...text, requirements: e.target.value })} /></Field>
        <Field label="Ponúkame" hint="Každá výhoda na vlastný riadok."><textarea rows={4} value={text.offers} onChange={(e) => setText({ ...text, offers: e.target.value })} /></Field>
        <Field label="Nemčina" hint="Nechaj prázdne, ak ju netreba. Napríklad: dohovoriť sa na stavbe, alebo A2."><input value={german?.level ?? ""} onChange={(e) => up({ languages: [...j.languages.filter((l) => l.lang !== "DE"), ...(e.target.value ? [{ lang: "DE" as const, level: e.target.value }] : [])] })} /></Field>
      </div>
      <div className="panel form"><h3>Odmena a podmienky</h3>
        {j.rates.map((r, i) => <div className="two" key={i}>
          <Field label={`Odmena${j.rates.length > 1 ? ` ${i + 1}` : ""} v eurách`}><input type="number" min={1} step="0.5" value={r.amount || ""} onChange={(e) => rate(i, { amount: Number(e.target.value) })} required /></Field>
          <Field label="Za"><select value={r.unit} onChange={(e) => rate(i, { unit: e.target.value as typeof r.unit })}><option value="hour">hodinu</option><option value="day">deň</option><option value="month">mesiac</option></select></Field>
          {j.rates.length > 1 && <Field label="Pre koho"><input value={r.role} onChange={(e) => rate(i, { role: e.target.value })} required /></Field>}
          {i > 0 && <button type="button" className="btn sm ghost dark" style={{ alignSelf: "end" }} onClick={() => up({ rates: j.rates.filter((_, k) => k !== i) })}>Odobrať</button>}
        </div>)}
        {j.rates.length < 5 && <div><button type="button" className="btn sm ghost dark" onClick={() => up({ rates: [...j.rates, { role: "", amount: 0, unit: "hour", currency: "EUR" }] })}>Pridať ďalšiu odmenu</button></div>}
        <div className="two">
          <Field label="Spolupráca"><select value={j.contractType} onChange={(e) => up({ contractType: e.target.value as ContractType })}>{Object.entries(CONTRACT_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
          <Field label="Počet miest"><input type="number" min={1} value={j.positions || ""} onChange={(e) => up({ positions: Number(e.target.value) })} required /></Field>
          <Field label="Hodín týždenne"><input type="number" min={1} max={80} value={j.hoursPerWeek || ""} onChange={(e) => up({ hoursPerWeek: Number(e.target.value) })} required /></Field>
          <label className="check"><input type="checkbox" checked={j.hoursPlus} onChange={(e) => up({ hoursPlus: e.target.checked })} /><span>Môže byť aj viac hodín</span></label>
        </div>
        <label className="check"><input type="checkbox" checked={j.accommodation} onChange={(e) => up({ accommodation: e.target.checked })} /><span>Ubytovanie zabezpečené</span></label>
      </div>
      <div className="panel form"><h3>Termín</h3>
        <Field label="Trvanie"><select value={j.duration.type} onChange={(e) => dur({ type: e.target.value as DurationType })}>{Object.entries(DURATION_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        <div className="two">
          {j.duration.type !== "rolling" && <Field label="Nástup"><input type="date" value={j.duration.start ?? ""} onChange={(e) => dur({ start: e.target.value || null })} required={j.duration.type === "fixed"} /></Field>}
          {j.duration.type === "fixed" && <Field label="Koniec"><input type="date" value={j.duration.end ?? ""} min={j.duration.start ?? undefined} onChange={(e) => dur({ end: e.target.value || null })} required /></Field>}
        </div>
        {j.duration.type === "seasonal" && <div className="fld"><span className="lb">Mesiace</span><div className="acts">{Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <label className="check" key={m}><input type="checkbox" checked={months.includes(m)} onChange={(e) => dur({ seasonMonths: e.target.checked ? [...months, m] : months.filter((x) => x !== m) })} /><span>{m}.</span></label>)}</div></div>}
        <Field label="Ponuka platí do" hint="Po tomto dni sama zmizne z webu. Prázdne pole znamená bez konca."><input type="date" value={j.validUntil ?? ""} onChange={(e) => up({ validUntil: e.target.value || undefined })} /></Field>
      </div>
      <div className="panel form"><h3>Miesto</h3>
        <Field label="Mesto"><select value={known ? j.location.city : ""} onChange={(e) => { const c = catalog.cities.find((x) => x.city === e.target.value); loc(c ?? { city: "", cityDe: "", region: "" }); }}>{catalog.cities.map((c) => <option key={c.city} value={c.city}>{c.city}</option>)}<option value="">Iné mesto</option></select></Field>
        {!known && <><div className="two">
          <Field label="Mesto po slovensky"><input value={j.location.city} onChange={(e) => loc({ city: e.target.value })} required /></Field>
          <Field label="Mesto po nemecky"><input value={j.location.cityDe} onChange={(e) => loc({ cityDe: e.target.value })} required /></Field>
          <Field label="Spolková krajina"><input list="regions" value={j.location.region} onChange={(e) => loc({ region: e.target.value })} required /></Field>
          <Field label="Zemepisná šírka" hint="Napríklad 48.137. V Mapách Google klikni pravým na mesto."><input type="number" step="any" min={47} max={56} value={j.location.lat} onChange={(e) => loc({ lat: Number(e.target.value) })} required /></Field>
          <Field label="Zemepisná dĺžka"><input type="number" step="any" min={5} max={16} value={j.location.lng} onChange={(e) => loc({ lng: Number(e.target.value) })} required /></Field>
        </div><datalist id="regions">{[...new Set(catalog.cities.map((c) => c.region))].map((r) => <option key={r} value={r} />)}</datalist></>}
      </div>
      <div className="panel form"><h3>Kontakt a fotka</h3>
        <div className="two">
          <Field label="Kontaktná osoba"><input value={j.recruiter.name} onChange={(e) => up({ recruiter: { ...j.recruiter, name: e.target.value } })} required /></Field>
          <Field label="Telefón"><input type="tel" value={j.recruiter.phone} onChange={(e) => up({ recruiter: { ...j.recruiter, phone: e.target.value } })} required /></Field>
        </div>
        <label className="check"><input type="checkbox" checked={j.recruiter.whatsapp} onChange={(e) => up({ recruiter: { ...j.recruiter, whatsapp: e.target.checked } })} /><span>Na čísle je WhatsApp</span></label>
        <label className="check"><input type="checkbox" checked={j.featured} onChange={(e) => up({ featured: e.target.checked })} /><span>Zobraziť medzi prvými</span></label>
        <PhotoField value={j.photoUrl} onChange={(photoUrl) => up({ photoUrl })} photos={catalog.photos} />
      </div>
      {err && <div className="msg err" role="alert">{err}</div>}
      <div className="acts"><button className="btn" value="approved" disabled={busy}>Uložiť a zverejniť</button><button className="btn ghost dark" value="pending" disabled={busy}>Uložiť ako skrytú</button><Link to="/admin/ponuky">Zrušiť</Link></div>
    </form>
  </>;
}
