import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { setConsent, useConsent } from "../lib/consent";

const TEXT = {
  sk: {
    label: "Nastavenie cookies", text: "Ak súhlasíš, použijeme Meta pixel. Ukáže nám, či naše reklamy na Facebooku a Instagrame fungujú. Web funguje aj bez neho.",
    more: "Viac o cookies", to: "/gdpr#cookies", now: "Teraz máš nastavené:", all: "súhlas s meraním reklám", necessary: "len nevyhnutné", no: "Len nevyhnutné", yes: "Súhlasím",
    gate: "Vyber si a ponuky sa hneď zobrazia. Pri oboch možnostiach uvidíš to isté.",
  },
  de: {
    label: "Cookie-Einstellungen", text: "Wenn Sie zustimmen, verwenden wir das Meta-Pixel. Es zeigt uns, ob unsere Werbung auf Facebook und Instagram funktioniert. Die Website funktioniert auch ohne.",
    more: "Mehr über Cookies", to: "/datenschutz#cookies", now: "Aktuell eingestellt:", all: "Zustimmung zur Werbemessung", necessary: "nur notwendige", no: "Nur notwendige", yes: "Zustimmen",
    gate: "",
  },
};

/** Pages that show job offers. Contact, the legal texts and the German company pages stay open without a choice. */
const LISTINGS = /^\/(prace(\/.*)?)?$/i;

/**
 * Both answers are equally easy, and the site works the same with either.
 * Until the first choice, pages with job offers are covered by a modal; elsewhere it is a bar at the bottom.
 */
export function CookieBar({ lang = "sk" }: { lang?: keyof typeof TEXT }) {
  const t = TEXT[lang];
  const { choice, open } = useConsent();
  const gate = choice === null && lang === "sk" && LISTINGS.test(useLocation().pathname);
  if (!open) return null;
  const content = (
    <div className="wrap">
      <div>
        <b>Cookies</b>
        <p>{t.text} <Link to={t.to}>{t.more}</Link></p>
        {gate && <p><b>{t.gate}</b></p>}
        {choice && <p>{t.now} <b>{choice === "all" ? t.all : t.necessary}</b>.</p>}
      </div>
      <div className="acts">
        <button type="button" className="btn" onClick={() => setConsent("necessary")}>{t.no}</button>
        <button type="button" className="btn" onClick={() => setConsent("all")}>{t.yes}</button>
      </div>
    </div>
  );
  return gate ? <Gate label={t.label}>{content}</Gate> : <section className="cookies" aria-label={t.label}>{content}</section>;
}

/** A modal that only a choice (or leaving the page) closes: the page behind it can't be clicked, tabbed to or scrolled. */
function Gate({ label, children }: { label: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const show = () => { if (ref.current && !ref.current.open) { ref.current.showModal(); ref.current.focus(); } };
  useEffect(show, []);
  // Browsers let a repeated Esc close a modal even when cancel is prevented, so it opens again.
  return <dialog ref={ref} tabIndex={-1} className="cookies gate" aria-label={label} onCancel={(e) => e.preventDefault()} onClose={show}>{children}</dialog>;
}
