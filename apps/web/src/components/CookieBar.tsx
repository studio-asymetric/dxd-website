import { Link } from "react-router-dom";
import { setConsent, useConsent } from "../lib/consent";

/** Both answers are equally easy, and the site works the same with either. */
export function CookieBar() {
  const { choice, open } = useConsent();
  if (!open) return null;
  return (
    <section className="cookies" aria-label="Nastavenie cookies">
      <div className="wrap">
        <div>
          <b>Cookies</b>
          <p>Ak súhlasíš, použijeme Meta pixel. Ukáže nám, či naše reklamy na Facebooku a Instagrame fungujú. Web funguje aj bez neho. <Link to="/gdpr#cookies">Viac o cookies</Link></p>
          {choice && <p>Teraz máš nastavené: <b>{choice === "all" ? "súhlas s meraním reklám" : "len nevyhnutné"}</b>.</p>}
        </div>
        <div className="acts">
          <button type="button" className="btn" onClick={() => setConsent("necessary")}>Len nevyhnutné</button>
          <button type="button" className="btn" onClick={() => setConsent("all")}>Súhlasím</button>
        </div>
      </div>
    </section>
  );
}
