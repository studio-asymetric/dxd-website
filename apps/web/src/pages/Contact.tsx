import { Link } from "react-router-dom";
import { telHref, useTitle, waHref } from "../lib/format";
import { ApplyBox } from "../components/ApplyForm";
import { useSite } from "../components/Layout";

export function Contact() {
  useTitle("Kontakt");
  const site = useSite();
  const p = site?.phoneSk ?? "+421 948 884 804";
  return (
    <div className="page"><div className="wrap" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(320px,100%),1fr))", gap: 40, alignItems: "start" }}>
      <div>
        <h1>Ozvi sa nám</h1>
        <div className="callbox" style={{ maxWidth: 420 }}>
          <span style={{ opacity: .7 }}>Slovensko</span><b>{p}</b>
          <span style={{ opacity: .7 }}>Nemecko</span><b>{site?.phoneDe ?? "+49 179 156 1816"}</b>
          <div className="row"><a className="btn sm" href={telHref(p)}>Zavolať</a><a className="btn sm ghost" href={waHref(p)}>WhatsApp</a><a className="btn sm ghost" href={`mailto:${site?.email}`}>E-mail</a></div>
        </div>
        <p>{site?.companyName}<br />{site?.address}<br />{site?.email}</p>
      </div>
      <ApplyBox title="Hľadám prácu" text="Vyber svoju profesiu, aj keď pre ňu teraz ponuku nemáme. Ozveme sa, keď budeme mať vhodnú zákazku." />
    </div></div>
  );
}

export function NotFound() {
  useTitle("Stránka sa nenašla");
  return <div className="page"><div className="wrap"><h1>Stránka sa nenašla</h1><p><Link to="/" className="btn">Na úvodnú stránku</Link></p></div></div>;
}
