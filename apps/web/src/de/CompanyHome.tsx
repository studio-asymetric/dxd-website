import { Link } from "react-router-dom";
import { useSite } from "../components/Layout";
import { photoUrl, telHref, useTitle } from "../lib/format";

/** Texts from the old dxdgroup.eu. */
const SERVICES = [
  {
    title: "Elektriker", photo: "photos/scaffold-tall.jpg",
    text: "Unsere qualifizierten Elektriker übernehmen Elektroinstallationen, Wartungsarbeiten und technische Inbetriebnahmen in Industrieanlagen, Gewerbegebäuden, Infrastrukturprojekten sowie im Wohnbau.",
    tasks: ["Elektroinstallationen in Industrie- und Bauprojekten", "Schaltschrankverdrahtung und Steuerungssysteme", "Installation elektrischer Anlagen in Gebäuden", "SPS-Integration und Automatisierung", "Fehlerdiagnose und Störungsbehebung", "Wartung und Instandhaltung elektrischer Systeme"],
  },
  {
    title: "Zertifizierte Schweißer", photo: "photos/welding-workshop.jpg",
    text: "Unsere Schweißer arbeiten mit verschiedenen Schweißverfahren, in Werkstätten ebenso wie direkt auf Baustellen und bei Montageprojekten.",
    tasks: ["MIG/MAG-Schweißen", "WIG-Schweißen", "Lichtbogenhandschweißen", "Rohrleitungs- und Pipeline-Schweißen", "Stahlkonstruktionen und Metallbau", "Schweißen von Spezial- und Edelwerkstoffen"],
  },
  {
    title: "Monteure", photo: "photos/scaffold-worker.jpg",
    text: "Unsere erfahrenen Monteure übernehmen Montagearbeiten bei Industrieanlagen, Bauprojekten und Produktionslinien sowie technische Installationen in Gebäuden.",
    tasks: ["Montage von Maschinen und Industrieanlagen", "Installation von Produktionslinien und technischen Systemen", "Präzisionsmontage mechanischer Komponenten", "Hydraulik- und Pneumatiksysteme", "Ausrichtung und Kalibrierung von Anlagen", "Inbetriebnahme technischer Systeme"],
  },
];
/** DXD's own finished jobs, the same as in the Slovak references, with their real photos. */
const PROJECTS = [
  { city: "Bremen", title: "Steildach mit Dämmung", text: "PIR-Platten auf den Sparren, Konterlattung und Lattung, Abdichtung der Kamine.", who: "2 Dachdecker", photo: "photos/zakazky/bremy.jpg" },
  { city: "Augsburg", title: "Flachdächer", text: "Abdichtung und Dämmung von Flachdächern.", who: "3 Dachdecker", photo: "photos/zakazky/augsburg.jpg" },
  { city: "Mudau", title: "Handputz", text: "Putzarbeiten im Innenbereich.", who: "3 Verputzer", photo: "photos/zakazky/mudau.jpg" },
  { city: "Warthausen", title: "Dacharbeiten", text: "Dach- und Hilfsarbeiten.", who: "2 Mitarbeiter", photo: "photos/zakazky/warthausen.jpg" },
];
const VALUES = [
  ["Zuverlässigkeit", "Wir stellen qualifizierte Arbeitskräfte pünktlich für Ihre Projekte in Europa bereit."],
  ["Erfahrung", "Langjährige Expertise in der Vermittlung von Fachkräften für Bau- und Industrieprojekte."],
  ["Flexibilität", "Wir passen uns Ihren Projektanforderungen und Zeitplänen an."],
  ["Qualität", "Qualifizierte Fachkräfte mit nachgewiesener Kompetenz für den europäischen Markt."],
];

export function CompanyHome() {
  useTitle("Fachkräfte für Industrie und Bau");
  const site = useSite();
  const phone = site?.phoneDe ?? "+49 179 156 1816", email = site?.email ?? "info@dxdgroup.eu";
  return (
    <>
      <section className="hero on-dark">
        <div className="wrap">
          <h1>Qualifizierte Fachkräfte für Industrie- und Bauprojekte</h1>
          <p>Zuverlässig. Flexibel. Einsatzbereit.</p>
          <div className="heroacts"><Link to="/unternehmen" className="btn big">Personal anfragen</Link><a className="btn big ghost" href={telHref(phone)}>{phone}</a></div>
        </div>
      </section>

      <section className="sec alt" id="leistungen">
        <div className="wrap">
          <h2>Leistungen</h2>
          <div className="grid services">
            {SERVICES.map((s) => (
              <article className="service" key={s.title}>
                <div className="ph" style={{ backgroundImage: `url(${photoUrl(s.photo)})` }} />
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                  <ul className="ck">{s.tasks.map((t) => <li key={t}>{t}</li>)}</ul>
                </div>
              </article>
            ))}
          </div>
          <p className="lead areas">Einsatzgebiete: Deutschland, Österreich, Tschechien und Slowakei.</p>
        </div>
      </section>

      <section className="sec" id="referenzen">
        <div className="wrap">
          <h2>Referenzen</h2>
          <div className="refrow four" tabIndex={0} role="group" aria-label="Realisierte Projekte">
            {PROJECTS.map((p) => (
              <article className="project" key={p.city}>
                <div className="ph" style={{ backgroundImage: `url(${photoUrl(p.photo)})` }} />
                <div><h4>{p.title}</h4><p>{p.text}</p><span>{p.who}, {p.city}</span></div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="sec dark" id="ueber-uns">
        <div className="wrap">
          <h2>Über uns</h2>
          <p className="lead">DXD s.r.o. steht für Präzision, Zuverlässigkeit und industrielle Expertise. Wir bringen qualifizierte Fachkräfte und anspruchsvolle Projekte zusammen.</p>
          <dl className="values">{VALUES.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        </div>
      </section>

      <section className="sec" id="kontakt">
        <div className="wrap general">
          <div>
            <h2>Welche Fachkräfte brauchen Sie?</h2>
            <p className="lead">Nennen Sie uns Beruf, Anzahl, Ort und Beginn. Wir melden uns schnellstmöglich bei Ihnen.</p>
            <Link to="/unternehmen" className="btn big">Personal anfragen</Link>
          </div>
          <div className="callbox">
            <span style={{ opacity: .7 }}>Deutschland</span><b>{phone}</b>
            <span style={{ opacity: .7 }}>Slowakei</span><b>{site?.phoneSk ?? "+421 948 884 804"}</b>
            <div className="row"><a className="btn sm" href={telHref(phone)}>Anrufen</a><a className="btn sm ghost" href={`mailto:${email}`}>{email}</a></div>
          </div>
        </div>
      </section>
    </>
  );
}
