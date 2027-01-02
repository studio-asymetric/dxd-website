import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, NavLink, Navigate, Outlet, Route, Routes, useNavigate, useOutletContext } from "react-router-dom";
import type { AdminUser } from "@dxd/contract";
import type { AdminApplication, AdminInquiry, EditableSettings, LoginResult, Role } from "@dxd/contract/admin";
import { asset, fmtDate, fmtDateTime, telHref, useTitle } from "../../lib/format";
import { act, live, toast, useLoad } from "./api";
import { JobEditor, JobList } from "./Jobs";
import { ReferenceList } from "./References";
import "./live.css";

const DOC_LABELS = { cv: "Životopis", a1: "A1", tradeLicence: "Živnosť" };
const STATUS = { new: "nová", contacted: "kontaktovaný", placed: "umiestnený", rejected: "zamietnutý" };
const ROLES: Record<Role, string> = { owner: "vlastník", admin: "administrátor", recruiter: "náborár" };

export function Head({ t, sub, children }: { t: string; sub?: string; children?: ReactNode }) {
  useTitle(`${t}, administrácia`);
  return <div className="sechd" style={{ marginBottom: 10 }}><div><h1>{t}</h1>{sub && <p className="sub">{sub}</p>}</div><div className="acts">{children}</div></div>;
}
export const Loading = ({ error }: { error: string }) => (error ? <div className="msg err" role="alert">{error}</div> : <p>Načítavam…</p>);

function Login() {
  useTitle("Prihlásenie");
  const nav = useNavigate();
  const [step, setStep] = useState<LoginResult | null>(null);
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const run = (fn: (d: FormData) => Promise<void>) => async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try { await fn(new FormData(e.currentTarget)); } catch (x) {
      setErr((x as Error).message);
      if (/začni znova|prihlás sa znova/.test((x as Error).message)) setStep(null);
    } finally { setBusy(false); }
  };
  return (
    <div className="login"><div className="box">
      <img src={asset("brand/dxd-01-primarne-horizontalne-modra.svg")} alt="DXD" />
      {!step ? (
        <form key="password" className="form" onSubmit={run(async (d) => setStep(await live.login(String(d.get("email")), String(d.get("password")))))}>
          <h3>Prihlásenie</h3>
          <div className="fld"><label htmlFor="l-email">E-mail</label><input id="l-email" name="email" type="email" autoComplete="username" required /></div>
          <div className="fld"><label htmlFor="l-pw">Heslo</label><input id="l-pw" name="password" type="password" autoComplete="current-password" required /></div>
          {err && <div className="msg err" role="alert">{err}</div>}<button className="btn" disabled={busy}>Pokračovať</button>
        </form>
      ) : (
        <form key="code" className="form" onSubmit={run(async (d) => { await live.verify(String(d.get("code"))); nav("/admin"); })}>
          <h3>{step.setup ? "Nastav si overovací kód" : "Overovací kód"}</h3>
          {step.setup && <>
            <p style={{ margin: 0 }}>Otvor v telefóne aplikáciu na overovacie kódy (napríklad Google Authenticator) a naskenuj tento obrázok. Pri každom prihlásení ti ukáže nový kód.</p>
            <img src={`data:image/svg+xml,${encodeURIComponent(step.setup.qrSvg)}`} alt="QR kód pre overovaciu aplikáciu" style={{ width: 190, height: 190, margin: "0 auto" }} />
            <details><summary>Neviem naskenovať</summary><p style={{ wordBreak: "break-all" }}>Zadaj v aplikácii tento kľúč: <b>{step.setup.secret}</b></p></details>
          </>}
          <div className="fld"><label htmlFor="l-code">6-miestny kód z aplikácie</label><input id="l-code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} autoFocus required /></div>
          {err && <div className="msg err" role="alert">{err}</div>}<button className="btn" disabled={busy}>Prihlásiť sa</button>
        </form>
      )}
      <p style={{ marginTop: 18, fontSize: 14 }}><Link to="/">← Späť na web</Link></p>
    </div></div>
  );
}

function Shell() {
  const nav = useNavigate();
  const [me, setMe] = useState<AdminUser | null | undefined>();
  useEffect(() => { live.me().then(setMe).catch(() => setMe(null)); }, []);
  if (me === undefined) return <p style={{ padding: 30 }}>Načítavam…</p>;
  if (!me) return <Navigate to="/admin/login" replace />;
  const items: [string, string][] = [["", "Prehľad"], ["prihlasky", "Prihlášky"], ["dopyty", "Dopyty firiem"], ["ponuky", "Ponuky"], ["referencie", "Referencie"],
    ...(me.role !== "recruiter" ? [["nastavenia", "Údaje na webe"] as [string, string]] : []), ...(me.role === "owner" ? [["pouzivatelia", "Používatelia"] as [string, string]] : []), ["ucet", "Moje heslo"]];
  return (
    <div className="adm">
      <aside>
        <img src={asset("brand/dxd-02-skratene-horizontalne-biela.svg")} alt="DXD" />
        {items.map(([to, l]) => <NavLink key={to} end={to === ""} to={`/admin/${to}`} className={({ isActive }) => (isActive ? "on" : "")}>{l}</NavLink>)}
        <a href="#odhlasit" onClick={async (e) => { e.preventDefault(); if (await act(live.logout)) nav("/admin/login"); }}>Odhlásiť</a>
        <Link to="/" style={{ marginTop: 20 }}>← Verejný web</Link>
      </aside>
      <main><Outlet context={me} /></main>
    </div>
  );
}

function Home() {
  const { data: d, error } = useLoad(live.overview);
  if (!d) return <Loading error={error} />;
  const warnings = [
    !d.noticesOn && "O nových prihláškach nikomu nechodí e-mail. Kým sa to nenastaví, kontroluj ich tu.",
    !d.deliveryOn && "Google tabuľka nie je pripojená. Prihlášky sa ukladajú iba tu.",
    d.deliveriesFailing > 0 && `Prihlášky, ktoré sa nepodarilo poslať do Google tabuľky: ${d.deliveriesFailing}. Sú uložené tu a posielanie sa opakuje.`,
    d.deliveriesToCheck > 0 && `Prihlášky, pri ktorých treba pozrieť do Google tabuľky, či tam už sú: ${d.deliveriesToCheck}. Nájdeš ich v časti Prihlášky.`,
    !d.inquiryDeliveryOn && `Tabuľka dopytov od firiem nie je pripojená. Dopyty sa ukladajú iba tu${d.inquiryNoticesOn ? "" : " a nikomu o nich nechodí e-mail"}.`,
    d.inquiriesStuck > 0 && `Dopyty od firiem, ktoré sa nedostali do Google tabuľky alebo ich tam treba skontrolovať: ${d.inquiriesStuck}. Nájdeš ich v časti Dopyty firiem.`,
    (!d.lastBackupAt || Date.now() - +new Date(d.lastBackupAt) > 36 * 3_600_000) && "Za posledný deň sa nevytvorila záloha.",
    d.freeDiskMb < 2000 && `Na serveri dochádza miesto (${d.freeDiskMb} MB). Pod 500 MB web prestane prijímať prihlášky.`,
  ].filter(Boolean);
  return <>
    <Head t="Prehľad" />
    {warnings.map((w) => <div className="msg err" key={String(w)} role="alert" style={{ marginBottom: 12 }}>{w}</div>)}
    <div className="kpis">{([["Nové prihlášky", d.applicationsNew], ["Prihlášky za 7 dní", d.applicationsWeek], ["Nové dopyty firiem", d.inquiriesNew], ["Ponuky na webe", d.jobsPublished]] as const).map(([l, v]) => <div className="kpi" key={l}><b>{v}</b><span>{l}</span></div>)}</div>
    {d.lastBackupAt && <p className="sub">Posledná záloha: {fmtDateTime(d.lastBackupAt)}</p>}
  </>;
}

type How = "retry" | "again" | "done";
/** For an application and for an enquiry from a company; `question` is asked before sending one as new. */
function DeliveryCell({ d, deliver, question, reload }: { d: AdminApplication["delivery"]; deliver: (how: How) => Promise<unknown>; question: string; reload: () => void }) {
  const send = async (how: How, done: string) => { if (await act(() => deliver(how), done)) { reload(); setTimeout(reload, 5000); } };
  if (d.state === "delivered") return d.number ? <>{d.number}</> : <span className="pill ok">je v tabuľke</span>;
  if (d.state === "off") return <small>nepripojené</small>;
  if (d.state === "check") return <><span className="pill error">skontroluj</span><br /><small>{d.lastError}</small>
    <div className="acts" style={{ marginTop: 6 }}><button className="btn sm ghost dark" onClick={() => send("done", "Označené")}>Je tam celá</button>
      <button className="btn sm ghost dark" onClick={() => { if (confirm(question)) void send("again", "Posielam znova"); }}>Poslať ako novú</button></div></>;
  return <><span className={`pill ${d.state === "failing" ? "error" : "pending"}`}>{d.state === "failing" ? "nepodarilo sa" : "čaká"}</span>{d.lastError && <><br /><small>{d.lastError}</small></>}<br />
    <button className="btn sm ghost dark" style={{ marginTop: 6 }} onClick={() => send("retry", "Posielam znova")}>Skúsiť znova</button></>;
}

function Applications() {
  const { data: list, error, reload } = useLoad(live.applications);
  const [filter, setFilter] = useState<AdminApplication["status"] | "">("");
  if (!list) return <Loading error={error} />;
  const shown = list.filter((a) => !filter || a.status === filter);
  const note = async (a: AdminApplication) => {
    const v = prompt(`Poznámka k uchádzačovi ${a.name}`, a.adminNote);
    if (v !== null && await act(() => live.updateApplication(a.id, { adminNote: v }), "Uložené")) reload();
  };
  const remove = async (a: AdminApplication) => {
    if (!confirm(`Natrvalo vymazať prihlášku ${a.name} aj s dokladmi?\n\nPriečinok na Google Disku a riadok v tabuľke treba vymazať zvlášť.`)) return;
    if (await act(() => live.deleteApplication(a.id), "Vymazané")) reload();
  };
  return <>
    <Head t="Prihlášky" sub="Doklady obsahujú osobné údaje. Stiahnuté súbory po použití vymaž." />
    <div className="tabs">{([["", "Všetky"], ...Object.entries(STATUS)] as [typeof filter, string][]).map(([k, l]) => <button key={k} className={filter === k ? "on" : ""} onClick={() => setFilter(k)}>{l}</button>)}</div>
    {!shown.length ? <div className="empty">Žiadne prihlášky.</div> :
      <div className="tw"><table className="tbl"><thead><tr><th>Uchádzač</th><th>Ponuka</th><th>Doklady</th><th>Google</th><th>Stav</th><th></th></tr></thead><tbody>
        {shown.map((a) => <tr key={a.id}>
          <td><b>{a.name}</b><br /><a href={telHref(a.phone)}>{a.phone}</a><br /><small>{fmtDateTime(a.createdAt)}</small></td>
          <td>{a.jobTitle}<br /><small>{[a.jobRef, a.profession, a.ico && `IČO ${a.ico}`].filter(Boolean).join(", ")}</small></td>
          <td>{a.documents.length ? a.documents.map((d) => <span key={d.id}><a href={live.documentUrl(d.id)} title={d.fileName}>{DOC_LABELS[d.kind]}</a> <small>{(d.size / 1024 / 1024).toLocaleString("sk-SK", { maximumFractionDigits: 1 })} MB</small><br /></span>) : <small>bez dokladov</small>}</td>
          <td><DeliveryCell d={a.delivery} deliver={(how) => live.deliver(a.id, how)} question="Poslať ako novú prihlášku? Ak je v tabuľke neúplný riadok a priečinok, vymaž ich." reload={reload} /></td>
          <td><select aria-label={`Stav: ${a.name}`} value={a.status} onChange={async (e) => { if (await act(() => live.updateApplication(a.id, { status: e.target.value as AdminApplication["status"] }))) reload(); }}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            {a.adminNote && <><br /><small>{a.adminNote}</small></>}</td>
          <td><div className="acts"><button className="btn sm ghost dark" onClick={() => note(a)}>Poznámka</button><button className="btn sm danger" onClick={() => remove(a)}>Vymazať</button></div></td>
        </tr>)}
      </tbody></table></div>}
  </>;
}

const UNITS = { months: "mes.", weeks: "týž.", open: "bez konca" };
function Inquiries() {
  const { data: list, error, reload } = useLoad(live.inquiries);
  if (!list) return <Loading error={error} />;
  const remove = async (i: AdminInquiry) => {
    if (confirm(`Natrvalo vymazať dopyt firmy ${i.company}?\n\nRiadok v Google tabuľke treba vymazať zvlášť.`) && await act(() => live.deleteInquiry(i.id), "Vymazané")) void reload();
  };
  return <>
    <Head t="Dopyty firiem" sub="Nemecké firmy, ktoré cez web hľadajú ľudí." />
    {!list.length ? <div className="empty">Žiadne dopyty.</div> :
      <div className="tw"><table className="tbl"><thead><tr><th>Firma</th><th>Koho hľadá</th><th>Kde a kedy</th><th>Google</th><th>Vybavené</th><th></th></tr></thead><tbody>
        {list.map((i) => <tr key={i.id}>
          <td><b>{i.company}</b><br />{i.contact}<br /><a href={telHref(i.phone)}>{i.phone}</a><br /><a href={`mailto:${i.email}`}>{i.email}</a><br /><small>{fmtDateTime(i.createdAt)}</small></td>
          <td>{i.positions.map((p, n) => <div key={n}>{p.count}× {p.role}, {p.rate} €/hod.</div>)}{i.notes && <small style={{ whiteSpace: "pre-wrap" }}>{i.notes}</small>}</td>
          <td>{i.location}<br />{i.startAsap ? "čo najskôr" : fmtDate(i.start)}, {i.durationValue} {UNITS[i.durationUnit]}<br /><small>splatnosť {i.payment === "0" ? "ihneď" : `${i.payment} dní`}</small></td>
          <td><DeliveryCell d={i.delivery} deliver={(how) => live.deliverInquiry(i.id, how)} question="Poslať dopyt do tabuľky ešte raz?" reload={reload} /></td>
          <td><input type="checkbox" style={{ width: 22, height: 22 }} aria-label={`Vybavené: ${i.company}`} checked={i.handled} onChange={async (e) => { if (await act(() => live.handleInquiry(i.id, e.target.checked))) void reload(); }} /></td>
          <td><button className="btn sm danger" onClick={() => remove(i)}>Vymazať</button></td>
        </tr>)}
      </tbody></table></div>}
  </>;
}

const SETTING_LABELS: Record<keyof EditableSettings, string> = {
  companyName: "Názov firmy", email: "E-mail", phoneSk: "Telefón SK", phoneDe: "Telefón DE", address: "Adresa",
  heroTitle: "Titulok úvodnej stránky", heroSubtitle: "Podtitulok", featuredCount: "Počet ponúk na úvodnej stránke, keď ich je viac ako 10",
};
function Settings() {
  const { data, error } = useLoad(live.settings);
  if (!data) return <Loading error={error} />;
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    void act(() => live.saveSettings({ ...(d as unknown as EditableSettings), featuredCount: Number(d.featuredCount) }), "Uložené");
  };
  return <>
    <Head t="Údaje na webe" />
    <form className="panel form" style={{ maxWidth: 640 }} onSubmit={save}>
      {(Object.keys(SETTING_LABELS) as (keyof EditableSettings)[]).map((k) => <div className="fld" key={k}><label htmlFor={`s-${k}`}>{SETTING_LABELS[k]}</label>
        <input id={`s-${k}`} name={k} type={k === "featuredCount" ? "number" : "text"} min={1} max={30} defaultValue={data[k]} required={k !== "heroSubtitle"} /></div>)}
      <button className="btn">Uložiť</button>
    </form>
  </>;
}

function Users() {
  const me = useOutletContext<AdminUser>();
  const { data: list, error, reload } = useLoad(live.users);
  const [secret, setSecret] = useState<{ email: string; password: string } | null>(null);
  if (!list) return <Loading error={error} />;
  const add = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget, d = new FormData(form);
    if (await act(async () => { const r = await live.addUser(String(d.get("name")), String(d.get("email")), d.get("role") as Role); setSecret({ email: r.user.email, password: r.password }); })) { form.reset(); void reload(); }
  };
  return <>
    <Head t="Používatelia" sub="Každý má vlastné heslo a overovací kód v telefóne." />
    {secret && <div className="msg" role="status" style={{ marginBottom: 16 }}>Heslo pre {secret.email}: <b style={{ userSelect: "all" }}>{secret.password}</b><br />Zobrazí sa iba teraz. Pošli ho bezpečne, najlepšie nie spolu s e-mailom.</div>}
    <div className="tw"><table className="tbl"><thead><tr><th>Meno</th><th>Rola</th><th>Posledné prihlásenie</th><th></th></tr></thead><tbody>
      {list.map((u) => <tr key={u.id}><td><b>{u.name}</b><br /><small>{u.email}</small></td><td>{ROLES[u.role]}</td><td>{u.lastLoginAt ? fmtDateTime(u.lastLoginAt) : "nikdy"}</td>
        <td>{u.id !== me.id && <div className="acts">
          <button className="btn sm ghost dark" onClick={async () => { if (confirm(`Vytvoriť nové heslo pre ${u.name}? Staré heslo aj overovací kód prestanú platiť.`)) await act(async () => setSecret({ email: u.email, password: (await live.resetUser(u.id)).password })); }}>Nové heslo a kód</button>
          <button className="btn sm danger" onClick={async () => { if (confirm(`Odstrániť používateľa ${u.name}?`) && await act(() => live.deleteUser(u.id), "Odstránené")) void reload(); }}>Odstrániť</button></div>}</td></tr>)}
    </tbody></table></div>
    <form className="panel form" style={{ marginTop: 22, maxWidth: 520 }} onSubmit={add}>
      <h3>Pridať používateľa</h3>
      <div className="fld"><label htmlFor="u-name">Meno</label><input id="u-name" name="name" required /></div>
      <div className="fld"><label htmlFor="u-email">E-mail</label><input id="u-email" name="email" type="email" required /></div>
      <div className="fld"><label htmlFor="u-role">Rola</label><select id="u-role" name="role" defaultValue="recruiter"><option value="recruiter">Náborár: prihlášky, ponuky, referencie</option><option value="admin">Administrátor: aj údaje na webe</option><option value="owner">Vlastník: aj používatelia</option></select></div>
      <button className="btn">Pridať</button>
    </form>
  </>;
}

function Account() {
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget, d = new FormData(form);
    if (d.get("next") !== d.get("again")) return toast("Nové heslá sa nezhodujú.");
    if (await act(() => live.changePassword(String(d.get("current")), String(d.get("next"))), "Heslo je zmenené")) form.reset();
  };
  return <>
    <Head t="Moje heslo" />
    <form className="panel form" style={{ maxWidth: 420 }} onSubmit={save}>
      <div className="fld"><label htmlFor="p-cur">Súčasné heslo</label><input id="p-cur" name="current" type="password" autoComplete="current-password" required /></div>
      <div className="fld"><label htmlFor="p-new">Nové heslo (aspoň 12 znakov)</label><input id="p-new" name="next" type="password" autoComplete="new-password" minLength={12} required /></div>
      <div className="fld"><label htmlFor="p-again">Nové heslo znova</label><input id="p-again" name="again" type="password" autoComplete="new-password" minLength={12} required /></div>
      <button className="btn">Zmeniť heslo</button>
    </form>
  </>;
}

export function LiveAdmin() {
  return <Routes>
    <Route path="login" element={<Login />} />
    <Route element={<Shell />}>
      <Route index element={<Home />} /><Route path="prihlasky" element={<Applications />} /><Route path="dopyty" element={<Inquiries />} />
      <Route path="ponuky" element={<JobList />} /><Route path="ponuky/nova" element={<JobEditor />} /><Route path="ponuky/:id" element={<JobEditor />} />
      <Route path="referencie" element={<ReferenceList />} /><Route path="nastavenia" element={<Settings />} />
      <Route path="pouzivatelia" element={<Users />} /><Route path="ucet" element={<Account />} />
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Route>
  </Routes>;
}
