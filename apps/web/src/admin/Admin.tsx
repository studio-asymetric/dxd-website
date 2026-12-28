import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, Navigate, Outlet, Route, Routes, useNavigate } from "react-router-dom";
import type { AdminUser, Application, Connector, ContactMessage, Dashboard, Email, Job, JobStatus, SiteSettings } from "@dxd/contract";
import { CONTRACT_LABELS, DOCUMENT_LABELS, FEATURES } from "@dxd/contract";
import { adminApi, hasAdminToken, setAdminToken, type WatchdogRow } from "../lib/api";
import { asset, fmtDateTime, rateText, topRate } from "../lib/format";

const toastEl = (m: string) => { const d = document.createElement("div"); d.className = "toast"; d.textContent = m; document.body.append(d); setTimeout(() => d.remove(), 2600); };
function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [d, setD] = useState<T | null>(null);
  const reload = () => fn().then(setD).catch((e) => toastEl(String(e.message)));
  useEffect(() => { reload(); }, deps); // eslint-disable-line
  return [d, reload, setD] as const;
}
const Pill = ({ s, label }: { s: string; label?: string }) => <span className={`pill ${s}`}>{label ?? s}</span>;
const STATUS_SK: Record<string, string> = { ok: "OK", running: "beží", paused: "pozastavený", error: "chyba", pending: "čaká na schválenie", approved: "schválená", rejected: "zamietnutá", expired: "expirovaná", new: "nová", contacted: "kontaktovaný", placed: "umiestnený" };

/* ---------- login with mocked 2FA ---------- */
function Login() {
  const nav = useNavigate();
  const [step, setStep] = useState<"pw" | "code">("pw");
  const [email, setEmail] = useState("admin@dxd.demo"); const [pw, setPw] = useState("dxd-demo"); const [code, setCode] = useState("");
  const [tok, setTok] = useState(""); const [err, setErr] = useState("");
  const login = async (e: React.FormEvent) => { e.preventDefault(); setErr(""); try { const r = await adminApi.login(email, pw); setTok(r.token); setStep("code"); } catch (x) { setErr((x as Error).message); } };
  const verify = async (e: React.FormEvent) => { e.preventDefault(); setErr(""); try { await adminApi.verify2fa(tok, code); setAdminToken(tok); nav("/admin"); } catch (x) { setErr((x as Error).message); } };
  return (
    <div className="login"><div className="box">
      <img src={asset("brand/dxd-01-primarne-horizontalne-modra.svg")} alt="DXD" />
      {step === "pw" ? (
        <form className="form" onSubmit={login}>
          <h3>Prihlásenie do administrácie</h3>
          <div className="hint">DEMO: údaje sú predvyplnené. Žiadne reálne zabezpečenie.</div>
          <div className="fld"><label>E-mail</label><input value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div className="fld"><label>Heslo</label><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
          {err && <div className="msg err">{err}</div>}<button className="btn">Pokračovať</button>
        </form>
      ) : (
        <form className="form" onSubmit={verify}>
          <h3>Dvojfaktorové overenie</h3>
          <div className="hint">DEMO: zadaj kód 000000</div>
          <div className="fld"><label>6-miestny kód z aplikácie</label><input inputMode="numeric" maxLength={6} autoFocus value={code} onChange={(e) => setCode(e.target.value)} /></div>
          {err && <div className="msg err">{err}</div>}<button className="btn">Overiť</button>
        </form>
      )}
      <p style={{ marginTop: 18, fontSize: 14 }}><Link to="/">← Späť na web</Link></p>
    </div></div>
  );
}

function Shell() {
  const nav = useNavigate();
  if (!hasAdminToken()) return <Navigate to="/admin/login" replace />;
  const items: [string, string][] = [["", "Prehľad"], ["pripojenia", "Konektory"], ["ponuky", "Ponuky"], ["prihlasky", "Prihlášky"], ["spravy", "Správy"], ...(FEATURES.watchdog ? [["strazcovia", "Strážcovia"] as [string, string]] : []), ["emaily", "E-maily"], ["nastavenia", "Nastavenia webu"], ["pouzivatelia", "Používatelia a 2FA"]];
  return (
    <div className="adm">
      <aside>
        <img src={asset("brand/dxd-02-skratene-horizontalne-biela.svg")} alt="DXD" />
        {items.map(([to, l]) => <NavLink key={to} end={to === ""} to={`/admin/${to}`} className={({ isActive }) => (isActive ? "on" : "")}>{l}</NavLink>)}
        <a href="#" onClick={(e) => { e.preventDefault(); setAdminToken(""); nav("/admin/login"); }}>Odhlásiť</a>
        <Link to="/" style={{ marginTop: 20 }}>← Verejný web</Link>
      </aside>
      <main><div className="demo" style={{ margin: "-30px -36px 24px" }}>DEMO administrácia: skutočnú správu ponúk bude mať DXD vo vlastnom systéme</div><Outlet /></main>
    </div>
  );
}

function Head({ t, sub, children }: { t: string; sub?: string; children?: ReactNode }) {
  return <div className="sechd" style={{ marginBottom: 10 }}><div><h1>{t}</h1>{sub && <p className="sub">{sub}</p>}</div><div className="acts">{children}</div></div>;
}

function Home() {
  const [d] = useLoad<Dashboard>(() => adminApi.dashboard());
  const [reset, ] = [async () => { await adminApi.resetDemo(); toastEl("Demo dáta obnovené"); location.reload(); }];
  if (!d) return <p>Načítavam…</p>;
  const max = Math.max(1, ...d.applicationsByDay.map((x) => x.count));
  const kp: [string, string | number][] = [["Ponuky celkom", d.jobsTotal], ["Čakajú na schválenie", d.jobsPending], ["Schválené dnes", d.jobsApprovedToday], ["Prihlášky za 7 dní", d.applicationsWeek], ...(FEATURES.watchdog ? [["Aktívni strážcovia", d.watchdogsActive] as [string, number]] : []), ["Odoslané e-maily", d.emailsSent], ["Konektory OK", `${d.connectorsOk}/${d.connectorsTotal}`]];
  return <>
    <Head t="Prehľad" sub="Stav webu a automatických konektorov"><button className="btn sm ghost" style={{ color: "var(--ink)" }} onClick={reset}>Obnoviť demo dáta</button></Head>
    <div className="kpis">{kp.map(([l, v]) => <div className="kpi" key={l}><b>{v}</b><span>{l}</span></div>)}</div>
    <h3 style={{ margin: "10px 0" }}>Prihlášky za posledných 14 dní</h3>
    <div className="bars">{d.applicationsByDay.map((x) => <div key={x.date} style={{ height: `${(x.count / max) * 100}%` }} title={x.date}><span>{x.count}</span></div>)}</div>
  </>;
}

function Connectors() {
  const [list, reload] = useLoad<Connector[]>(() => adminApi.connectors());
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { if (list?.some((c) => c.status === "running")) { const t = setTimeout(reload, 4500); return () => clearTimeout(t); } }, [list]); // eslint-disable-line
  if (!list) return <p>Načítavam…</p>;
  return <>
    <Head t="Konektory" sub="Automatické preberanie ponúk z nemeckých portálov (ukážkové zdroje). Nové ponuky čakajú na schválenie." />
    <div className="tw"><table className="tbl"><thead><tr><th>Zdroj</th><th>Stav</th><th>Plán</th><th>Posledný beh</th><th>Ponúk</th><th></th></tr></thead><tbody>
      {list.map((c) => <>
        <tr key={c.id}><td><b>{c.name}</b><br /><small>{c.url}</small></td><td><Pill s={c.status} label={STATUS_SK[c.status]} />{c.errorMessage && <><br /><small style={{ color: "var(--bad)" }}>{c.errorMessage}</small></>}</td>
          <td>{c.schedule}</td><td>{fmtDateTime(c.lastRunAt)}<br /><small>+{c.jobsLastRun} nových</small></td><td>{c.jobsFound}</td>
          <td><div className="acts"><button className="btn sm" disabled={c.status === "running"} onClick={async () => { await adminApi.runConnector(c.id); toastEl("Spustené"); reload(); }}>Spustiť</button>
            <button className="btn sm ghost" style={{ color: "var(--ink)" }} onClick={async () => { await adminApi.toggleConnector(c.id); reload(); }}>{c.status === "paused" ? "Obnoviť" : "Pozastaviť"}</button>
            <button className="btn sm ghost" style={{ color: "var(--ink)" }} onClick={() => setOpen(open === c.id ? null : c.id)}>Log</button></div></td></tr>
        {open === c.id && <tr><td colSpan={6}><div className="log">{c.log.map((l, i) => <div key={i} className={l.level}>{fmtDateTime(l.at)} [{l.level}] {l.message}</div>)}</div></td></tr>}
      </>)}
    </tbody></table></div>
  </>;
}

function Jobs() {
  const [st, setSt] = useState<JobStatus | "">("pending");
  const [list, reload] = useLoad<Job[]>(() => adminApi.jobs(st || undefined), [st]);
  const act = async (j: Job, patch: Partial<Job>, msg: string) => { const r = await adminApi.updateJob(j.id, patch); toastEl(r.alertsSent ? `${msg}. Strážcovia: odoslaných ${r.alertsSent} upozornení` : msg); reload(); };
  return <>
    <Head t="Ponuky" sub={FEATURES.watchdog ? "Schvaľovanie ponúk. Schválenie spustí okamžité upozornenia strážcom (pozri E-maily)." : "Schvaľovanie ponúk."} />
    <div className="tabs">{([["pending", "Čakajú"], ["approved", "Schválené"], ["rejected", "Zamietnuté"], ["expired", "Expirované"], ["", "Všetky"]] as const).map(([k, l]) => <button key={k} className={st === k ? "on" : ""} onClick={() => setSt(k as JobStatus | "")}>{l}</button>)}</div>
    <div className="tw"><table className="tbl"><thead><tr><th>Ponuka</th><th>Miesto</th><th>Odmena</th><th>Zdroj</th><th>Stav</th><th></th></tr></thead><tbody>
      {list?.map((j) => <tr key={j.id}>
        <td><b>{j.title}</b><br /><small>{j.ref} · {CONTRACT_LABELS[j.contractType]}</small></td><td>{j.location.city}</td><td>{rateText(topRate(j))}</td><td>{j.source.connectorName}</td>
        <td><Pill s={j.status} label={STATUS_SK[j.status]} />{j.featured && <> <Pill s="ok" label="TOP" /></>}</td>
        <td><div className="acts">
          {j.status !== "approved" && <button className="btn sm" onClick={() => act(j, { status: "approved" }, "Ponuka schválená")}>Schváliť</button>}
          {j.status === "pending" && <button className="btn sm danger" onClick={() => act(j, { status: "rejected" }, "Ponuka zamietnutá")}>Zamietnuť</button>}
          {j.status === "approved" && <button className="btn sm ghost" style={{ color: "var(--ink)" }} onClick={() => act(j, { featured: !j.featured }, j.featured ? "TOP zrušené" : "Označené TOP")}>{j.featured ? "Zrušiť TOP" : "TOP"}</button>}
          {j.status === "approved" && <Link className="btn sm ghost" style={{ color: "var(--ink)" }} to={`/prace/${j.slug}`} target="_blank">Náhľad</Link>}
        </div></td></tr>)}
    </tbody></table></div>
  </>;
}

/** Only what the applicant was asked: the short web form leaves most of these unknown. */
const appDetails = (a: Application) => [
  [a.hasTradeLicence === undefined ? "" : a.hasTradeLicence ? "živnosť" : "bez živnosti", a.hasA1 === undefined ? "" : a.hasA1 ? "A1" : "bez A1", a.ownCar === undefined ? "" : a.ownCar ? "auto" : "bez auta"].filter(Boolean).join(" · "),
  [a.earliestStart && `nástup ${a.earliestStart}`, a.languages].filter(Boolean).join(" · "),
].filter(Boolean);

function Applications() {
  const [list, reload] = useLoad<Application[]>(() => adminApi.applications());
  return <>
    <Head t="Prihlášky" sub="Prihlášky na konkrétne ponuky aj zo všeobecného formulára" />
    <div className="tw"><table className="tbl"><thead><tr><th>Uchádzač</th><th>Ponuka</th><th>Kontakt</th><th>Detaily</th><th>Stav</th></tr></thead><tbody>
      {list?.map((a) => <tr key={a.id}><td><b>{a.name}</b><br /><small>{fmtDateTime(a.createdAt)}</small></td><td>{a.jobTitle}<br /><small>{[a.jobRef, a.profession].filter(Boolean).join(" · ")}</small></td>
        <td>{a.phone}{a.whatsapp ? " (WA)" : ""}<br /><small>{a.email}</small>{a.ico && <><br /><small>IČO {a.ico}</small></>}</td>
        <td><small>{appDetails(a).map((l) => <span key={l}>{l}<br /></span>)}{a.documents.length ? [...new Set(a.documents.map((f) => DOCUMENT_LABELS[f.kind]))].join(", ") : "bez príloh"}</small></td>
        <td><select value={a.status} onChange={async (e) => { await adminApi.updateApplication(a.id, { status: e.target.value as Application["status"] }); reload(); }}>{Object.entries({ new: "nová", contacted: "kontaktovaný", placed: "umiestnený", rejected: "zamietnutý" }).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td></tr>)}
    </tbody></table></div>
  </>;
}

function Messages() {
  const [list, reload] = useLoad<ContactMessage[]>(() => adminApi.messages());
  return <><Head t="Správy" sub="Správy z kontaktného formulára" />
    <div className="tw"><table className="tbl"><tbody>{list?.map((m) => <tr key={m.id}><td><b>{m.name}</b><br /><small>{m.contact} · {fmtDateTime(m.createdAt)}</small></td><td>{m.message}</td>
      <td><button className="btn sm" disabled={m.handled} onClick={async () => { await adminApi.updateMessage(m.id, { handled: true }); reload(); }}>{m.handled ? "Vybavené" : "Označiť ako vybavené"}</button></td></tr>)}</tbody></table></div></>;
}

function Watchdogs() {
  const [list, reload] = useLoad<WatchdogRow[]>(() => adminApi.watchdogs());
  const freq = { instant: "hneď", daily: "denne", both: "hneď + denne" };
  return <>
    <Head t="Strážcovia ponúk" sub="Odberatelia e-mailových upozornení podľa tagov a miest">
      <button className="btn sm" onClick={async () => { const r = await adminApi.runDigest(); toastEl(`Denný prehľad odoslaný: ${r.sent}`); reload(); }}>Odoslať denný prehľad teraz</button></Head>
    <div className="tw"><table className="tbl"><thead><tr><th>E-mail</th><th>Tagy</th><th>Mestá</th><th>Frekvencia</th><th>Zodpovedá</th><th>Odoslané</th><th></th></tr></thead><tbody>
      {list?.map((w) => <tr key={w.id}><td><b>{w.email}</b><br />{!w.confirmed && <Pill s="pending" label="nepotvrdený" />}{!w.active && <Pill s="error" label="zrušený" />}</td>
        <td>{w.tags.map((t) => <span className="pill" key={t} style={{ marginRight: 4 }}>{t}</span>)}{w.minRate ? <small> od {w.minRate} €/h</small> : null}</td><td>{w.cities.join(", ") || "všade"}</td><td>{freq[w.frequency]}</td><td>{w.matching}</td>
        <td>{w.sentCount}×<br /><small>{w.lastSentAt ? fmtDateTime(w.lastSentAt) : "nikdy"}</small></td>
        <td><div className="acts"><button className="btn sm ghost" style={{ color: "var(--ink)" }} onClick={async () => { await adminApi.testWatchdog(w.id); toastEl("Testovací e-mail v logu"); }}>Test</button>
          <button className="btn sm ghost" style={{ color: "var(--ink)" }} onClick={async () => { await adminApi.updateWatchdog(w.id, { active: !w.active }); reload(); }}>{w.active ? "Vypnúť" : "Zapnúť"}</button></div></td></tr>)}
    </tbody></table></div></>;
}

function Emails() {
  const [list] = useLoad<Omit<Email, "html">[]>(() => adminApi.emails());
  const [open, setOpen] = useState<Email | null>(null);
  const kinds: Record<string, string> = { "application-admin": "prihláška → admin", "application-confirm": "prihláška → uchádzač", "contact-admin": "kontakt → admin", "watchdog-confirm": "strážca: potvrdenie", "watchdog-instant": "strážca: ihneď", "watchdog-digest": "strážca: denný prehľad", test: "test" };
  return <>
    <Head t="E-maily" sub="V ukážke sa nič neposiela. Každý e-mail sa uloží sem. Po pripojení Brevo (kľúč v Nastaveniach) pôjdu reálne." />
    {!list?.length && <div className="empty">Zatiaľ žiadne e-maily. Odošli prihlášku na webe.</div>}
    {!!list?.length && <div className="tw"><table className="tbl"><thead><tr><th>Čas</th><th>Typ</th><th>Komu</th><th>Predmet</th><th></th></tr></thead><tbody>
      {list.map((e) => <tr key={e.id}><td>{fmtDateTime(e.createdAt)}</td><td><Pill s="new" label={kinds[e.kind]} /></td><td>{e.to}</td><td>{e.subject}</td><td><button className="btn sm" onClick={async () => setOpen(await adminApi.email(e.id))}>Náhľad</button></td></tr>)}
    </tbody></table></div>}
    {open && <div className="modal" onClick={() => setOpen(null)}><div onClick={(e) => e.stopPropagation()}><p><b>Komu:</b> {open.to}<br /><b>Predmet:</b> {open.subject}</p><div dangerouslySetInnerHTML={{ __html: open.html }} /><button className="btn sm" onClick={() => setOpen(null)}>Zavrieť</button></div></div>}
  </>;
}

function Settings() {
  const [s, , setS] = useLoad<SiteSettings>(() => adminApi.settings());
  if (!s) return <p>Načítavam…</p>;
  const up = (k: keyof SiteSettings, v: unknown) => setS({ ...s, [k]: v } as SiteSettings);
  const F = ({ k, l, type = "text" }: { k: keyof SiteSettings; l: string; type?: string }) => <div className="fld"><label>{l}</label><input type={type} value={String(s[k] ?? "")} onChange={(e) => up(k, type === "number" ? Number(e.target.value) : e.target.value)} /></div>;
  return <>
    <Head t="Nastavenia webu"><button className="btn" onClick={async () => { await adminApi.saveSettings(s); toastEl("Uložené"); }}>Uložiť</button></Head>
    <div className="panel form"><h3>Firma a kontakty</h3><div className="two"><F k="companyName" l="Názov" /><F k="email" l="E-mail" /></div><div className="two"><F k="phoneSk" l="Telefón SK" /><F k="phoneDe" l="Telefón DE" /></div><F k="address" l="Adresa" /></div>
    <div className="panel form"><h3>Úvodná stránka</h3><F k="heroTitle" l="Titulok" /><div className="fld"><label>Podtitulok</label><textarea rows={2} value={s.heroSubtitle} onChange={(e) => up("heroSubtitle", e.target.value)} /></div><F k="featuredCount" l="Počet TOP ponúk na úvodnej" type="number" />
      <div className="fld"><label>Zdroj fotiek</label><select value={s.photoSource} onChange={(e) => up("photoSource", e.target.value)}><option value="local">DXD fotky</option><option value="pexels">Pexels</option><option value="unsplash">Unsplash</option></select></div></div>
    <div className="panel form"><h3>E-maily</h3>
      <div className="fld"><label>Poskytovateľ</label><select value={s.emailProvider} onChange={(e) => up("emailProvider", e.target.value)}><option value="log">Len log (demo)</option><option value="brevo">Brevo</option></select></div>
      <div className="fld"><label>Brevo API kľúč (nastavuje sa na serveri)</label><input disabled value={s.brevoApiKeyMasked || "nenastavený"} /></div>
      <div className="fld"><label>Príjemcovia prihlášok (po jednom na riadok)</label><textarea rows={3} value={s.adminRecipients.join("\n")} onChange={(e) => up("adminRecipients", e.target.value.split("\n").map((x) => x.trim()).filter(Boolean))} /></div>
      {FEATURES.watchdog && <F k="watchdogDigestHour" l="Hodina denného prehľadu (0–23)" type="number" />}</div>
  </>;
}

function Users() {
  const [list, reload] = useLoad<AdminUser[]>(() => adminApi.users());
  return <>
    <Head t="Používatelia a 2FA" sub="Správa administrátorov a dvojfaktorového overenia (ukážka)" />
    <div className="tw"><table className="tbl"><thead><tr><th>Meno</th><th>E-mail</th><th>Rola</th><th>Posledné prihlásenie</th><th>2FA</th></tr></thead><tbody>
      {list?.map((u) => <tr key={u.id}><td><b>{u.name}</b></td><td>{u.email}</td><td><Pill s="new" label={u.role} /></td><td>{u.lastLoginAt ? fmtDateTime(u.lastLoginAt) : "nikdy"}</td>
        <td><label className="sw"><input type="checkbox" style={{ width: "auto" }} checked={u.twoFactor} onChange={async (e) => { await adminApi.updateUser(u.id, { twoFactor: e.target.checked }); reload(); }} />{u.twoFactor ? "zapnuté" : "vypnuté"}</label></td></tr>)}
    </tbody></table></div>
    <div className="panel" style={{ marginTop: 22, maxWidth: 520 }}><h3>Nastavenie 2FA</h3><p>V ukážke je overovací kód vždy <b>000000</b>. V ostrej verzii sem príde QR kód pre aplikáciu na overovanie.</p>
      <div style={{ width: 120, height: 120, background: "repeating-conic-gradient(#050D1F 0 25%, #fff 0 50%) 0 0/20px 20px", border: "8px solid #fff", outline: "1px solid var(--line)" }} /></div>
  </>;
}

export function AdminRoutes() {
  return <Routes>
    <Route path="login" element={<Login />} />
    <Route element={<Shell />}>
      <Route index element={<Home />} /><Route path="pripojenia" element={<Connectors />} /><Route path="ponuky" element={<Jobs />} />
      <Route path="prihlasky" element={<Applications />} /><Route path="spravy" element={<Messages />} />{FEATURES.watchdog && <Route path="strazcovia" element={<Watchdogs />} />}
      <Route path="emaily" element={<Emails />} /><Route path="nastavenia" element={<Settings />} /><Route path="pouzivatelia" element={<Users />} />
    </Route>
  </Routes>;
}
