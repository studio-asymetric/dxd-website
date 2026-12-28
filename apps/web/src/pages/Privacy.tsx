import type { ReactNode } from "react";
import { openConsent } from "../lib/consent";
import { useTitle } from "../lib/format";
import { useSite } from "../components/Layout";

/** A fact only DXD can supply. Everything marked like this has to be gone before launch. */
const Todo = ({ children }: { children: ReactNode }) => <mark>[doplní DXD: {children}]</mark>;

/** DRAFT, not legal advice. DXD has to confirm it, ideally with a lawyer; then remove the draft box and every <Todo>. */
export function Privacy() {
  useTitle("Ochrana osobných údajov");
  const site = useSite();
  return (
    <div className="page"><div className="wrap legal">
      <h1>Ochrana osobných údajov</h1>
      <div className="draft">
        <b>Návrh textu. Neplatí, kým ho nepotvrdí DXD.</b>
        <p>Pred spustením treba doplniť alebo potvrdiť:</p>
        <ul>
          <li>IČO a zápis v obchodnom registri,</li>
          <li>kontakt pre otázky k osobným údajom a či má DXD zodpovednú osobu,</li>
          <li>ako dlho sa uchovávajú prihlášky a prílohy a kto ich maže,</li>
          <li>právny základ pre jednotlivé účely,</li>
          <li>právny základ pre rodné číslo, ktoré môže byť vo formulári A1 (formulár je pri prihláške povinný),</li>
          <li>či a ktoré údaje dostávajú klienti v Nemecku,</li>
          <li>kto má prístup k priečinkom na Google Drive, na aký účet sú vedené a aká zmluva s Googlom platí,</li>
          <li>kto prevádzkuje server webu a kde je,</li>
          <li>kto spravuje účet Meta, z ktorého bežia reklamy.</li>
        </ul>
      </div>

      <section>
        <h2>Kto spracúva tvoje údaje</h2>
        <p>{site?.companyName ?? "DXD s.r.o."}, {site?.address ?? "Mostová 27, 034 01 Ružomberok, Slovensko"}, IČO <Todo>IČO</Todo>, zápis v registri <Todo>register, oddiel, vložka</Todo>.</p>
        <p>S otázkami k osobným údajom píš na <Todo>e-mail pre ochranu údajov</Todo> alebo volaj {site?.phoneSk ?? "+421 948 884 804"}.</p>
      </section>

      <section>
        <h2>Aké údaje spracúvame</h2>
        <ul>
          <li><b>Prihláška na konkrétnu ponuku:</b> meno a priezvisko, telefón, IČO, profesia, životopis, formulár A1 a živnostenský list.</li>
          <li><b>Všeobecná prihláška:</b> meno a priezvisko, telefón, profesia a životopis, ak ho priložíš.</li>
          <li><b>Telefonát, WhatsApp alebo e-mail:</b> tvoj kontakt a to, čo nám napíšeš alebo povieš.</li>
          <li><b>Návšteva webu:</b> technické údaje, ktoré server potrebuje na zobrazenie stránky, napríklad IP adresa.</li>
        </ul>
        <p>Formulár A1 a životopis môžu obsahovať aj ďalšie údaje, napríklad dátum narodenia, adresu alebo rodné číslo. Neposielaj nám dokumenty, ktoré si nepýtame, a z tých ostatných vynechaj údaje o zdraví.</p>
      </section>

      <section>
        <h2>Prečo ich spracúvame</h2>
        <ul>
          <li><b>Aby sme vybavili tvoju prihlášku a dohodli s tebou zákazku.</b> Právny základ: kroky pred uzatvorením zmluvy na tvoju žiadosť (čl. 6 ods. 1 písm. b GDPR) <Todo>potvrdiť</Todo>.</li>
          <li><b>Aby sme sa ti ozvali, keď budeme mať vhodnú zákazku.</b> Právny základ: tvoj súhlas (čl. 6 ods. 1 písm. a GDPR) <Todo>potvrdiť</Todo>.</li>
          <li><b>Aby sme zistili, či fungujú naše reklamy.</b> Právny základ: tvoj súhlas v lište cookies (čl. 6 ods. 1 písm. a GDPR).</li>
        </ul>
        <p>Bez životopisu, formulára A1 a živnostenského listu prihlášku na konkrétnu ponuku cez web neodošleš. Môžeš nám zavolať.</p>
      </section>

      <section>
        <h2>Kde sú uložené a kto ich vidí</h2>
        <ul>
          <li><b>Google (Google Drive a Tabuľky):</b> údaje z prihlášky sa zapíšu do tabuľky a prílohy sa uložia do samostatného priečinka pre každého uchádzača.</li>
          <li><b>Prevádzkovateľ servera, na ktorom beží web:</b> <Todo>názov a krajina</Todo>.</li>
          <li><b>Ľudia z DXD, ktorí majú na starosti nábor:</b> <Todo>kto má prístup</Todo>.</li>
          <li><b>Klienti v Nemecku, pre ktorých by si pracoval:</b> <Todo>či a ktoré údaje dostávajú</Todo>.</li>
          <li><b>Meta Platforms Ireland:</b> údaje o návšteve webu, len ak súhlasíš s meraním reklám. Obsah prihlášky ani prílohy jej neposielame.</li>
          <li><b>OpenStreetMap:</b> z jej serverov sa načítavajú mapy pri ponukách, takže vidí tvoju IP adresu.</li>
        </ul>
        <p>Google a Meta môžu údaje spracúvať aj mimo Európskej únie, najmä v USA. Záruky pre taký prenos: <Todo>potvrdiť podľa zmlúv</Todo>.</p>
      </section>

      <section>
        <h2>Ako dlho ich uchovávame</h2>
        <ul>
          <li>Prihláška a prílohy, ak sa dohodneme na spolupráci: <Todo>doba</Todo>.</li>
          <li>Prihláška a prílohy, ak sa nedohodneme: <Todo>doba</Todo>.</li>
          <li>Všeobecná prihláška: <Todo>doba</Todo>, najdlhšie do odvolania súhlasu.</li>
        </ul>
      </section>

      <section>
        <h2>Aké máš práva</h2>
        <p>Môžeš nás požiadať o prístup k svojim údajom, ich opravu, vymazanie, obmedzenie spracúvania alebo prenos. Môžeš namietať proti spracúvaniu. Súhlas môžeš kedykoľvek odvolať, na spracúvanie pred odvolaním to nemá vplyv.</p>
        <p>Ak si myslíš, že s údajmi nenarábame správne, môžeš podať návrh na <a href="https://dataprotection.gov.sk" target="_blank" rel="noreferrer">Úrad na ochranu osobných údajov Slovenskej republiky</a>.</p>
      </section>

      <section id="cookies">
        <h2>Cookies a Meta pixel</h2>
        <p><b>Nevyhnutné.</b> Web si v tvojom prehliadači pamätá tvoju voľbu o cookies (dxd_cookies) a do zatvorenia karty aj to, kde si na stránke skončil (dxd_scroll). Tieto údaje nikam neposiela.</p>
        <p><b>Meranie reklám, len s tvojím súhlasom.</b> Meta pixel uloží cookie _fbp (90 dní), a ak prídeš z reklamy, aj _fbc (90 dní). Meta sa dozvie, ktoré stránky si navštívil a že si odoslal prihlášku, nie však čo v nej je. Kým nesúhlasíš, pixel sa vôbec nenačíta.</p>
        <p><button type="button" className="btn" onClick={openConsent}>Zmeniť nastavenie cookies</button></p>
      </section>
    </div></div>
  );
}
