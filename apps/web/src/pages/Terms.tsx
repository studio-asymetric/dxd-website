import { Link } from "react-router-dom";
import { COMPANY } from "../lib/company";
import { telHref, useTitle } from "../lib/format";
import { useSite } from "../components/Layout";

/** Terms of using the website. The work itself is agreed in a separate contract. Written by us and proposed to DXD. */
export function Terms() {
  useTitle("Podmienky používania");
  const site = useSite();
  const phone = site?.phoneSk ?? "+421 948 884 804", email = site?.email ?? "info@dxdgroup.eu";
  return (
    <div className="page"><div className="wrap legal">
      <h1>Podmienky používania</h1>
      <p>Tieto podmienky platia pre používanie tohto webu a pre prihlášky, ktoré cez neho pošleš. Podmienky samotnej práce sa dohodnú v osobitnej zmluve.</p>

      <section>
        <h2>1. Kto web prevádzkuje</h2>
        <p>{COMPANY.name}, {COMPANY.street}, {COMPANY.city}, IČO {COMPANY.ico}, {COMPANY.registerSk} (ďalej „DXD“).</p>
        <p>Kontakt: <a href={`mailto:${email}`}>{email}</a>, <a href={telHref(phone)}>{phone}</a>.</p>
      </section>

      <section>
        <h2>2. Pre koho sú ponuky</h2>
        <p>Ponuky sú pre remeselníkov, ktorí majú aspoň 18 rokov a pracujú alebo chcú pracovať na živnosť. Ak je pri ponuke uvedené niečo iné, platí to, čo je pri ponuke.</p>
      </section>

      <section>
        <h2>3. Čo znamená zverejnená ponuka</h2>
        <ul>
          <li>Ponuka na webe je informácia o zákazke. Nie je to návrh na uzavretie zmluvy.</li>
          <li>Odmena, termín nástupu, trvanie, ubytovanie a ďalšie podrobnosti sa môžu do uzavretia zmluvy zmeniť. Platí to, čo si dohodneme v zmluve.</li>
          <li>Ponuku môžeme kedykoľvek upraviť alebo stiahnuť, napríklad keď je zákazka obsadená.</li>
          <li>Ilustračné fotografie nemusia zobrazovať konkrétne pracovisko.</li>
        </ul>
      </section>

      <section>
        <h2>4. Prihláška</h2>
        <ul>
          <li>Odoslanie prihlášky cez web je bezplatné a k ničomu ťa nezaväzuje. Kedykoľvek ju môžeš stiahnuť, stačí sa nám ozvať.</li>
          <li>Odoslaním prihlášky nevzniká zmluva ani nárok na zákazku.</li>
          <li>Uvádzaj pravdivé údaje a prikladaj len svoje platné doklady.</li>
          <li>Prihlášku posielaj len za seba, alebo za niekoho, kto ťa o to požiadal.</li>
        </ul>
      </section>

      <section>
        <h2>5. Zmluva</h2>
        <p>Ak sa na zákazke dohodneme, uzavrieme osobitnú zmluvu. Odmena, fakturácia, splatnosť, ubytovanie a povinnosti oboch strán sa riadia ňou. Ak sa zmluva líši od tohto webu, platí zmluva.</p>
      </section>

      <section>
        <h2>6. Ako web používať</h2>
        <ul>
          <li>Neposielaj cez formuláre vírusy, hromadné správy ani cudzie údaje bez súhlasu ich majiteľa.</li>
          <li>Nezasahuj do fungovania webu a neobchádzaj jeho zabezpečenie.</li>
          <li>Texty, fotografie, logo a grafika patria DXD alebo ich autorom. Odkaz na ponuku môžeš voľne zdieľať, na iné použitie potrebuješ náš súhlas.</li>
        </ul>
      </section>

      <section>
        <h2>7. Zodpovednosť</h2>
        <p>Staráme sa, aby boli informácie na webe správne a web fungoval. Nevieme však zaručiť, že bude dostupný bez prerušenia a že sa v ňom nikdy neobjaví chyba. Za obsah cudzích stránok, na ktoré odkazujeme, zodpovedajú ich prevádzkovatelia. Zodpovednosť, ktorú zákon nedovoľuje vylúčiť alebo obmedziť, zostáva nedotknutá.</p>
      </section>

      <section>
        <h2>8. Osobné údaje</h2>
        <p>Ako narábame s tvojimi údajmi a dokladmi, je opísané na stránke <Link to="/gdpr">Ochrana osobných údajov</Link>.</p>
      </section>

      <section>
        <h2>9. Záverečné ustanovenia</h2>
        <p>Tieto podmienky sa riadia právom Slovenskej republiky. Môžeme ich zmeniť. Na tvoju prihlášku sa vzťahuje znenie, ktoré platilo, keď si ju odoslal.</p>
        <p>Ak nie si s niečím spokojný, napíš nám. Väčšinu vecí vyriešime dohodou, inak rozhodnú slovenské súdy.</p>
        <p>Podmienky platia od 2. januára 2027.</p>
      </section>
    </div></div>
  );
}
