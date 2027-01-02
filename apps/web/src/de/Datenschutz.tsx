import { Link } from "react-router-dom";
import { useSite } from "../components/Layout";
import { COMPANY } from "../lib/company";
import { openConsent } from "../lib/consent";
import { telHref, useTitle } from "../lib/format";

/** The privacy text for companies. Workers have the Slovak one in pages/Privacy.tsx; its note applies here too. */
export function Datenschutz() {
  useTitle("Datenschutz");
  const site = useSite();
  const phone = site?.phoneDe ?? "+49 179 156 1816", email = site?.email ?? "info@dxdgroup.eu";
  return (
    <div className="page"><div className="wrap legal">
      <h1>Datenschutz</h1>
      <p>Hier erfahren Sie, welche personenbezogenen Daten wir verarbeiten, wenn Sie unsere Website besuchen oder als Unternehmen Personal anfragen. Es gelten die Datenschutz-Grundverordnung (DSGVO) und das slowakische Datenschutzgesetz Nr. 339/2026. Für Bewerbungen gilt die <Link to="/gdpr" lang="sk" hrefLang="sk">slowakische Datenschutzerklärung</Link>.</p>

      <section>
        <h2>Verantwortlicher</h2>
        <p>{COMPANY.name}, {COMPANY.street}, {COMPANY.city}, Slowakei, Firmennummer (IČO) {COMPANY.ico}, {COMPANY.registerDe} (im Folgenden „DXD“).</p>
        <p>Fragen und Anträge zum Datenschutz richten Sie bitte an <a href={`mailto:${email}`}>{email}</a> oder <a href={telHref(phone)}>{phone}</a>.</p>
      </section>

      <section>
        <h2>Welche Daten wir verarbeiten</h2>
        <ul>
          <li><b>Anfrage über das Formular:</b> Firmenname, Ansprechpartner, E-Mail, Telefon, gesuchte Fachkräfte mit Anzahl und Stundensatz, Einsatzort, Beginn und Dauer, Zahlungsziel und Ihre Anmerkungen.</li>
          <li><b>Anruf oder E-Mail:</b> Ihre Kontaktdaten und der Inhalt Ihrer Nachricht.</li>
          <li><b>Besuch der Website:</b> technische Daten, die der Server zur Anzeige und zum Schutz der Website benötigt, zum Beispiel IP-Adresse, Zeitpunkt des Zugriffs und Browsertyp.</li>
        </ul>
      </section>

      <section>
        <h2>Zwecke und Rechtsgrundlagen</h2>
        <ul>
          <li><b>Bearbeitung Ihrer Anfrage und Zusammenarbeit:</b> vorvertragliche Maßnahmen und Vertragserfüllung, wenn Sie selbst Vertragspartner sind (Art. 6 Abs. 1 lit. b DSGVO). Wenn Sie für ein Unternehmen anfragen, ist es unser berechtigtes Interesse, die Anfrage zu beantworten und mit dem Unternehmen zusammenzuarbeiten (Art. 6 Abs. 1 lit. f DSGVO).</li>
          <li><b>Gesetzliche Pflichten,</b> vor allem in Buchhaltung und Steuern, wenn ein Vertrag zustande kommt (Art. 6 Abs. 1 lit. c DSGVO).</li>
          <li><b>Betrieb und Sicherheit der Website sowie Durchsetzung unserer Rechte:</b> unser berechtigtes Interesse daran (Art. 6 Abs. 1 lit. f DSGVO).</li>
          <li><b>Messung unserer Werbung:</b> Ihre Einwilligung im Cookie-Hinweis (Art. 6 Abs. 1 lit. a DSGVO).</li>
        </ul>
        <p>Sie sind nicht verpflichtet, uns Daten zu geben. Ohne die Pflichtfelder können Sie das Formular jedoch nicht absenden. Rufen Sie uns in diesem Fall gern an. Automatisierte Entscheidungen oder Profiling finden nicht statt.</p>
      </section>

      <section>
        <h2>Empfänger</h2>
        <ul>
          <li><b>Zuständige Personen bei DXD</b> und, soweit nötig, der technische Betreuer unserer Website.</li>
          <li><b>Hetzner Online GmbH, Deutschland:</b> betreibt den Server, auf dem die Website läuft und Anfragen gespeichert werden.</li>
          <li><b>Google (Tabellen und E-Mail):</b> Dort bearbeiten wir Ihre Anfrage.</li>
          <li><b>Meta Platforms Ireland:</b> Daten über den Besuch der Website, nur wenn Sie zustimmen. Der Inhalt Ihrer Anfrage wird nicht übermittelt.</li>
          <li><b>Buchhaltung, Rechtsberatung und Behörden,</b> wenn ein Gesetz es verlangt oder es zum Schutz unserer Rechte nötig ist.</li>
        </ul>
        <p>Wir verkaufen Ihre Daten nicht. Google und Meta können Daten auch in den USA verarbeiten. Grundlage dafür sind das EU-US Data Privacy Framework oder die Standardvertragsklauseln der Europäischen Kommission. Eine Kopie der Garantien senden wir Ihnen auf Anfrage.</p>
      </section>

      <section>
        <h2>Speicherdauer</h2>
        <ul>
          <li><b>Anfragen ohne Vertrag:</b> höchstens 12 Monate nach Eingang.</li>
          <li><b>Wenn ein Vertrag zustande kommt:</b> für die Dauer der Zusammenarbeit und danach so lange, wie es das Gesetz verlangt. Buchhaltungsunterlagen bewahren wir 10 Jahre auf.</li>
          <li><b>Technische Serverprotokolle:</b> nur solange sie für Sicherheit und Fehlersuche nötig sind.</li>
        </ul>
        <p>Danach löschen wir die Daten. Aus den Sicherungskopien des Servers verschwinden sie spätestens 30 Tage nach der Löschung.</p>
      </section>

      <section>
        <h2>Ihre Rechte</h2>
        <ul>
          <li>Sie können Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und Datenübertragbarkeit verlangen.</li>
          <li><b>Sie können der Verarbeitung widersprechen,</b> die auf unserem berechtigten Interesse beruht.</li>
          <li><b>Eine Einwilligung können Sie jederzeit widerrufen.</b> Die Verarbeitung bis zum Widerruf bleibt rechtmäßig.</li>
        </ul>
        <p>Eine Nachricht an die oben genannten Kontakte genügt. Wir antworten innerhalb eines Monats, für Sie kostenlos.</p>
        <p>Sie können sich außerdem bei einer Datenschutzbehörde beschweren, zum Beispiel an Ihrem Aufenthaltsort oder bei der <a href="https://dataprotection.gov.sk" target="_blank" rel="noreferrer">slowakischen Datenschutzbehörde</a>.</p>
      </section>

      <section id="cookies">
        <h2>Cookies und Meta-Pixel</h2>
        <p><b>Notwendig.</b> Ihr Browser merkt sich Ihre Cookie-Auswahl (dxd_cookies) und bis zum Schließen des Tabs die Position auf der Seite (dxd_scroll). Diese Daten werden nicht übermittelt.</p>
        <p><b>Werbemessung, nur mit Ihrer Zustimmung.</b> Das Meta-Pixel speichert das Cookie _fbp (90 Tage) und, wenn Sie über eine Anzeige kommen, _fbc (90 Tage). Meta erfährt, welche Seiten Sie besucht haben. Für die Erhebung und Übermittlung dieser Daten sind wir gemeinsam mit Meta verantwortlich, für die weitere Verarbeitung Meta allein. Mehr dazu in der <a href="https://www.facebook.com/privacy/policy" target="_blank" rel="noreferrer">Datenschutzrichtlinie von Meta</a>. Ohne Ihre Zustimmung wird das Pixel nicht geladen.</p>
        <p><button type="button" className="btn" onClick={openConsent}>Cookie-Einstellungen ändern</button></p>
      </section>

      <p>Wenn sich etwas ändert, passen wir diesen Text an. Stand: 2. Januar 2027.</p>
    </div></div>
  );
}
