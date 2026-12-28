import { useState } from "react";
import { api } from "../lib/api";
import { telHref, useTitle, waHref } from "../lib/format";
import { useSite } from "../components/Layout";

export function Contact() {
  useTitle("Kontakt");
  const site = useSite();
  const [done, setDone] = useState(false); const [err, setErr] = useState("");
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const d = new FormData(e.currentTarget);
    if (d.get("website")) return;
    try { await api.sendContact({ name: String(d.get("name")), contact: String(d.get("contact")), message: String(d.get("message")) }); setDone(true); } catch (x) { setErr((x as Error).message); }
  };
  const p = site?.phoneSk ?? "+421 948 884 804";
  return (
    <div className="page"><div className="wrap" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(320px,100%),1fr))", gap: 40 }}>
      <div>
        <span className="eyebrow">Kontakt</span><h1>Ozvi sa nám</h1>
        <div className="callbox" style={{ maxWidth: 420 }}>
          <span style={{ opacity: .7 }}>Slovensko</span><b>{p}</b>
          <span style={{ opacity: .7 }}>Nemecko</span><b>{site?.phoneDe ?? "+49 179 156 1816"}</b>
          <div className="row"><a className="btn sm" href={telHref(p)}>Zavolať</a><a className="btn sm ghost" href={waHref(p)}>WhatsApp</a><a className="btn sm ghost" href={`mailto:${site?.email}`}>E-mail</a></div>
        </div>
        <p>{site?.companyName}<br />{site?.address}<br />{site?.email}</p>
      </div>
      <div className="panel" style={{ alignSelf: "start" }}>
        <h3>Napíš nám</h3>
        {done ? <div className="msg">Správu sme prijali, ozveme sa čo najskôr.</div> : (
          <form className="form" onSubmit={submit}>
            <input className="hp" name="website" tabIndex={-1} autoComplete="off" />
            <div className="fld"><label>Meno</label><input name="name" required /></div>
            <div className="fld"><label>E-mail alebo telefón</label><input name="contact" required /></div>
            <div className="fld"><label>Správa</label><textarea name="message" rows={5} required /></div>
            {err && <div className="msg err">{err}</div>}
            <button className="btn">Odoslať</button>
          </form>
        )}
      </div>
    </div></div>
  );
}

export function Legal({ title }: { title: string }) {
  useTitle(title);
  return <div className="page"><div className="wrap"><h1>{title}</h1><p>Tu bude text dodaný spoločnosťou DXD s.r.o. (ukážková verzia webu).</p></div></div>;
}
