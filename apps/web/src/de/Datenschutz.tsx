import type { ReactNode } from "react";
import { useSite } from "../components/Layout";
import { openConsent } from "../lib/consent";
import { addressDe, useTitle } from "../lib/format";

const Todo = ({ children }: { children: ReactNode }) => <mark lang="sk">[doplní DXD: {children}]</mark>;

/** DRAFT for companies, not legal advice. DXD has to confirm it together with the Slovak page (pages/Privacy.tsx). */
export function Datenschutz() {
  useTitle("Datenschutz");
  const site = useSite();
  return (
    <div className="page"><div className="wrap legal">
      <h1>Datenschutz</h1>
      <div className="draft" lang="sk"><b>Návrh textu. Neplatí, kým ho nepotvrdí DXD.</b><p>Týka sa firiem, ktoré posielajú dopyt. Uchádzačov sa týka slovenská stránka o ochrane údajov.</p></div>
      <section>
        <h2>Verantwortlicher</h2>
        <p>{site?.companyName ?? "DXD s.r.o."}, {addressDe(site?.address)}. Firmennummer (IČO): <Todo>IČO a zápis v registri</Todo>. Fragen zum Datenschutz: <Todo>e-mail</Todo>.</p>
      </section>
      <section>
        <h2>Ihre Anfrage</h2>
        <p>Wenn Sie Personal anfragen, speichern wir Ihre Angaben: Firmenname, Ansprechpartner, E-Mail, Telefon, gesuchte Fachkräfte, Einsatzdetails und Anmerkungen. Wir verwenden sie, um Ihre Anfrage zu bearbeiten und Ihnen zu antworten.</p>
        <p>Rechtsgrundlage: vorvertragliche Maßnahmen auf Ihre Anfrage (Art. 6 Abs. 1 lit. b DSGVO) und Ihre Einwilligung (Art. 6 Abs. 1 lit. a DSGVO) <Todo>potvrdiť</Todo>. Speicherdauer: <Todo>doba</Todo>.</p>
      </section>
      <section>
        <h2>Empfänger</h2>
        <ul>
          <li><b>Google (Google Tabellen):</b> Dort bearbeitet DXD die Anfragen.</li>
          <li><b>Betreiber des Servers dieser Website:</b> <Todo>názov a krajina</Todo>.</li>
          <li><b>Meta Platforms Ireland:</b> Daten über den Besuch der Website, nur wenn Sie zustimmen. Der Inhalt Ihrer Anfrage wird nicht übermittelt.</li>
        </ul>
        <p>Google und Meta können Daten auch außerhalb der Europäischen Union verarbeiten, vor allem in den USA. Garantien dafür: <Todo>potvrdiť podľa zmlúv</Todo>.</p>
      </section>
      <section>
        <h2>Ihre Rechte</h2>
        <p>Sie können Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und Datenübertragbarkeit verlangen und der Verarbeitung widersprechen. Eine Einwilligung können Sie jederzeit mit Wirkung für die Zukunft widerrufen. Sie können sich außerdem bei einer Datenschutzbehörde beschweren, zum Beispiel an Ihrem Sitz oder in der Slowakei (<a href="https://dataprotection.gov.sk" target="_blank" rel="noreferrer">dataprotection.gov.sk</a>).</p>
      </section>
      <section id="cookies">
        <h2>Cookies und Meta-Pixel</h2>
        <p><b>Notwendig.</b> Ihr Browser merkt sich Ihre Cookie-Auswahl (dxd_cookies) und bis zum Schließen des Tabs die Position auf der Seite (dxd_scroll). Diese Daten werden nicht übermittelt.</p>
        <p><b>Werbemessung, nur mit Ihrer Zustimmung.</b> Das Meta-Pixel speichert das Cookie _fbp (90 Tage) und, wenn Sie über eine Anzeige kommen, _fbc (90 Tage). Ohne Ihre Zustimmung wird das Pixel nicht geladen.</p>
        <p><button type="button" className="btn" onClick={openConsent}>Cookie-Einstellungen ändern</button></p>
      </section>
    </div></div>
  );
}
