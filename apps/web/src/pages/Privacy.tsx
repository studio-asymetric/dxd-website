import { Link } from "react-router-dom";
import { COMPANY } from "../lib/company";
import { openConsent } from "../lib/consent";
import { telHref, useTitle } from "../lib/format";
import { useSite } from "../components/Layout";

/**
 * Written by us and proposed to DXD, which is responsible for it. It has to match what the site really does:
 * when the forms, recipients or retention (RETENTION_DAYS) change, change it here and in the German version too.
 */
export function Privacy() {
  useTitle("Ochrana osobných údajov");
  const site = useSite();
  const phone = site?.phoneSk ?? "+421 948 884 804", email = site?.email ?? "info@dxdgroup.eu";
  return (
    <div className="page"><div className="wrap legal">
      <h1>Ochrana osobných údajov</h1>
      <p>Tu sa dočítaš, aké údaje od teba máme, keď navštíviš náš web alebo nám pošleš prihlášku, načo ich používame a čo s nimi môžeš urobiť. Riadime sa nariadením GDPR (EÚ) 2016/679 a zákonom č. 339/2026 Z. z. o ochrane osobných údajov.</p>

      <section>
        <h2>Kto spracúva tvoje údaje</h2>
        <p>{COMPANY.name}, {COMPANY.street}, {COMPANY.city}, IČO {COMPANY.ico}, {COMPANY.registerSk} (ďalej „DXD“).</p>
        <p>S otázkami a žiadosťami k osobným údajom píš na <a href={`mailto:${email}`}>{email}</a> alebo volaj <a href={telHref(phone)}>{phone}</a>.</p>
      </section>

      <section>
        <h2>Aké údaje spracúvame</h2>
        <ul>
          <li><b>Prihláška na konkrétnu ponuku:</b> meno a priezvisko, telefón, IČO, profesia, životopis, formulár A1 a živnostenský list.</li>
          <li><b>Všeobecná prihláška:</b> meno a priezvisko, telefón, profesia a životopis, ak ho priložíš.</li>
          <li><b>Telefonát, WhatsApp alebo e-mail:</b> tvoj kontakt a to, čo nám napíšeš alebo povieš.</li>
          <li><b>Príprava spolupráce:</b> ak sa dohodneme, vypýtame si aj údaje potrebné na zmluvu a fakturáciu, napríklad dátum narodenia, adresu a DIČ.</li>
          <li><b>Návšteva webu:</b> technické údaje, ktoré server potrebuje na zobrazenie a ochranu stránky, napríklad IP adresa, čas návštevy a typ prehliadača.</li>
        </ul>
        <p>Životopis a formulár A1 môžu obsahovať aj ďalšie údaje, napríklad dátum narodenia, adresu alebo rodné číslo. Rodné číslo používame len na overenie, že formulár A1 patrí tebe. Neposielaj nám dokumenty, ktoré si nepýtame, ani údaje o zdraví.</p>
      </section>

      <section>
        <h2>Prečo ich spracúvame</h2>
        <ul>
          <li><b>Aby sme vybavili tvoju prihlášku na ponuku a dohodli s tebou zákazku.</b> Právny základ: kroky pred uzatvorením zmluvy na tvoju žiadosť a plnenie zmluvy (čl. 6 ods. 1 písm. b GDPR).</li>
          <li><b>Aby sme sa ti ozvali, keď budeme mať vhodnú zákazku.</b> Týka sa všeobecnej prihlášky. Právny základ: tvoj súhlas (čl. 6 ods. 1 písm. a GDPR).</li>
          <li><b>Aby sme splnili zákonné povinnosti,</b> najmä v účtovníctve a daniach, ak spolu uzavrieme zmluvu. Právny základ: zákonná povinnosť (čl. 6 ods. 1 písm. c GDPR).</li>
          <li><b>Aby web fungoval, bol bezpečný a zobrazil mapu,</b> a aby sme odpovedali na tvoje otázky a vedeli obhájiť svoje právne nároky. Právny základ: náš oprávnený záujem na týchto veciach (čl. 6 ods. 1 písm. f GDPR).</li>
          <li><b>Aby sme zistili, či fungujú naše reklamy.</b> Právny základ: tvoj súhlas v lište cookies (čl. 6 ods. 1 písm. a GDPR).</li>
        </ul>
        <p>Údaje nám dať nemusíš. Bez povinných polí a dokumentov však prihlášku cez web neodošleš. Vtedy nám môžeš zavolať.</p>
        <p>O tvojej prihláške rozhodujú ľudia. Nepoužívame automatizované rozhodovanie ani profilovanie.</p>
      </section>

      <section>
        <h2>Kto ich dostane</h2>
        <ul>
          <li><b>Ľudia z DXD, ktorí majú na starosti nábor a zmluvy,</b> a v nevyhnutnom rozsahu ten, kto nám technicky spravuje web.</li>
          <li><b>Klienti a partnerské firmy v Nemecku:</b> ak s tebou riešime konkrétnu zákazku, dostanú len údaje, ktoré na ňu potrebujú.</li>
          <li><b>Hetzner Online GmbH, Nemecko:</b> prevádzkuje server, na ktorom beží web a ukladajú sa prihlášky.</li>
          <li><b>Google (Disk, Tabuľky a e-mail):</b> údaje z prihlášky vedieme v tabuľke a prílohy v samostatnom priečinku pre každého uchádzača.</li>
          <li><b>Meta Platforms Ireland:</b> údaje o návšteve webu, len ak súhlasíš s meraním reklám. Obsah prihlášky ani prílohy jej neposielame. Ak nám napíšeš cez WhatsApp, správu prenáša táto služba.</li>
          <li><b>OpenStreetMap Foundation, Spojené kráľovstvo:</b> z jej serverov sa načítavajú mapy pri ponukách, takže vidí tvoju IP adresu.</li>
          <li><b>Účtovník, právny poradca a úrady,</b> ak to vyžaduje zákon alebo ochrana našich práv.</li>
        </ul>
        <p>Tvoje údaje nepredávame. Google a Meta ich môžu spracúvať aj v USA. Taký prenos chráni rámec ochrany osobných údajov medzi EÚ a USA (Data Privacy Framework) alebo štandardné zmluvné doložky schválené Európskou komisiou. Pre Spojené kráľovstvo platí rozhodnutie Európskej komisie o primeranej ochrane. Kópiu záruk ti na požiadanie pošleme.</p>
      </section>

      <section>
        <h2>Ako dlho ich uchovávame</h2>
        <ul>
          <li><b>Prihláška na ponuku, ak sa nedohodneme:</b> najviac 12 mesiacov od jej prijatia.</li>
          <li><b>Všeobecná prihláška:</b> najviac 12 mesiacov od jej prijatia alebo kým neodvoláš súhlas, podľa toho, čo nastane skôr.</li>
          <li><b>Ak spolu uzavrieme zmluvu:</b> počas spolupráce a potom tak dlho, ako vyžaduje zákon. Účtovné doklady uchovávame 10 rokov.</li>
          <li><b>Otázky cez telefón, WhatsApp alebo e-mail:</b> kým ich nevybavíme, najviac 12 mesiacov.</li>
          <li><b>Technické záznamy servera:</b> len kým sú potrebné na bezpečnosť a hľadanie chýb.</li>
        </ul>
        <p>Potom údaje vymažeme. Zo záloh servera zmiznú najneskôr do 30 dní od vymazania.</p>
      </section>

      <section>
        <h2>Aké máš práva</h2>
        <ul>
          <li>Môžeš si vypýtať kópiu svojich údajov, dať ich opraviť, vymazať alebo preniesť inam a žiadať, aby sme ich spracúvanie obmedzili.</li>
          <li><b>Môžeš namietať</b> proti spracúvaniu, ktoré robíme z oprávneného záujmu.</li>
          <li><b>Súhlas môžeš kedykoľvek odvolať.</b> Na spracúvanie pred odvolaním to nemá vplyv.</li>
        </ul>
        <p>Stačí napísať alebo zavolať na kontakty vyššie. Odpovieme do jedného mesiaca a nič za to neplatíš.</p>
        <p>Ak si myslíš, že s údajmi nenarábame správne, môžeš podať sťažnosť na <a href="https://dataprotection.gov.sk" target="_blank" rel="noreferrer">Úrad na ochranu osobných údajov Slovenskej republiky</a>.</p>
      </section>

      <section id="cookies">
        <h2>Cookies a Meta pixel</h2>
        <p><b>Nevyhnutné.</b> Web si v tvojom prehliadači pamätá tvoju voľbu o cookies (dxd_cookies) a do zatvorenia karty aj to, kde si na stránke skončil (dxd_scroll). Tieto údaje nikam neposiela. Ponuky práce sa zobrazia, až keď si v okne cookies vyberieš jednu z možností. Je jedno ktorú, uvidíš to isté.</p>
        <p><b>Meranie reklám, len s tvojím súhlasom.</b> Meta pixel uloží cookie _fbp (90 dní), a ak prídeš z reklamy, aj _fbc (90 dní). Meta sa dozvie, ktoré stránky si navštívil a že si odoslal prihlášku, nie však čo v nej je. Za zber týchto údajov a ich odoslanie zodpovedáme spoločne s Metou, za ďalšie spracúvanie zodpovedá Meta sama. Viac je v jej <a href="https://www.facebook.com/privacy/policy" target="_blank" rel="noreferrer">zásadách ochrany súkromia</a>. Kým nesúhlasíš, pixel sa vôbec nenačíta.</p>
        <p><button type="button" className="btn" onClick={openConsent}>Zmeniť nastavenie cookies</button></p>
      </section>

      <p>Ak sa niečo zmení, upravíme aj tento text. Pravidlá používania webu sú v <Link to="/obchodne-podmienky">podmienkach</Link>. Posledná úprava: 2. januára 2027.</p>
    </div></div>
  );
}
