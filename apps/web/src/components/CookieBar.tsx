import { Link } from "react-router-dom";
import { setConsent, useConsent } from "../lib/consent";

const TEXT = {
  sk: {
    label: "Nastavenie cookies", text: "Ak súhlasíš, použijeme Meta pixel. Ukáže nám, či naše reklamy na Facebooku a Instagrame fungujú. Web funguje aj bez neho.",
    more: "Viac o cookies", to: "/gdpr#cookies", now: "Teraz máš nastavené:", all: "súhlas s meraním reklám", necessary: "len nevyhnutné", no: "Len nevyhnutné", yes: "Súhlasím",
  },
  de: {
    label: "Cookie-Einstellungen", text: "Wenn Sie zustimmen, verwenden wir das Meta-Pixel. Es zeigt uns, ob unsere Werbung auf Facebook und Instagram funktioniert. Die Website funktioniert auch ohne.",
    more: "Mehr über Cookies", to: "/datenschutz#cookies", now: "Aktuell eingestellt:", all: "Zustimmung zur Werbemessung", necessary: "nur notwendige", no: "Nur notwendige", yes: "Zustimmen",
  },
};

/** Both answers are equally easy, and the site works the same with either. */
export function CookieBar({ lang = "sk" }: { lang?: keyof typeof TEXT }) {
  const t = TEXT[lang];
  const { choice, open } = useConsent();
  if (!open) return null;
  return (
    <section className="cookies" aria-label={t.label}>
      <div className="wrap">
        <div>
          <b>Cookies</b>
          <p>{t.text} <Link to={t.to}>{t.more}</Link></p>
          {choice && <p>{t.now} <b>{choice === "all" ? t.all : t.necessary}</b>.</p>}
        </div>
        <div className="acts">
          <button type="button" className="btn" onClick={() => setConsent("necessary")}>{t.no}</button>
          <button type="button" className="btn" onClick={() => setConsent("all")}>{t.yes}</button>
        </div>
      </div>
    </section>
  );
}
