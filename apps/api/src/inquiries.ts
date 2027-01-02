import { INQUIRY_DURATION_UNITS, INQUIRY_PAYMENT_DAYS, MAX_INQUIRY_POSITIONS, type InquiryInput } from "@dxd/contract";
import type { AdminInquiry } from "@dxd/contract/admin.ts";
import type { Config } from "./config.ts";
import type { Db } from "./db.ts";
import { notify } from "./mail.ts";
import { now, uid, UserError } from "./util.ts";

/**
 * Enquiries from German companies (page /unternehmen). Each is saved here first and then passed to DXD's script
 * for the sheet "DXD dopyty", in the same shape as the old website sent it.
 */
export const INQUIRY_LINK = { path: "dopyty", label: "Otvoriť dopyty" };
export const inquiryLimitMessage = "Von diesem Anschluss kamen zu viele Anfragen. Bitte versuchen Sie es in einer Stunde erneut oder rufen Sie uns an.";
const ALERT_AFTER = 5;

type Data = Omit<InquiryInput, "consent">;
interface Row {
  id: string; created_at: string; data: string; handled: number; attempts: number; sending: number; needs_check: number;
  last_error: string | null; delivered_at: string | null; remote_id: string | null;
}

/** The form checks all of this too, so these sentences are only for what slips past it. */
function read(body: unknown): Data {
  const b = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
  const bad = (field: string): never => { throw new UserError(`Bitte prüfen Sie das Feld „${field}“.`); };
  const str = (v: unknown, field: string, max: number, required = true) => {
    const s = typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim() : "";
    return (required && !s) || s.length > max ? bad(field) : s;
  };
  const pick = <T extends string>(v: unknown, field: string, allowed: readonly T[]): T => (allowed.includes(v as T) ? (v as T) : bad(field));

  if (!Array.isArray(b.positions) || !b.positions.length || b.positions.length > MAX_INQUIRY_POSITIONS) bad("Gesuchte Fachkräfte");
  const positions = (b.positions as Record<string, unknown>[]).map((p) => {
    const count = p?.count, rate = str(p?.rate, "Stundensatz", 10), amount = Number(rate.replace(",", "."));
    if (typeof count !== "number" || !Number.isInteger(count) || count < 1 || count > 200) return bad("Anzahl");
    if (!/^\d{1,3}([.,]\d{1,2})?$/.test(rate) || amount < 0.01 || amount > 500) return bad("Stundensatz");
    return { role: str(p.role, "Beruf / Tätigkeit", 80), count, rate };
  });
  const startAsap = b.startAsap === true, start = startAsap ? "" : str(b.start, "Einsatzbeginn", 10);
  if (!startAsap && (!/^\d{4}-\d{2}-\d{2}$/.test(start) || Number.isNaN(Date.parse(start)))) bad("Einsatzbeginn");
  const durationUnit = pick(b.durationUnit, "Einsatzdauer", INQUIRY_DURATION_UNITS);
  const durationValue = durationUnit === "open" ? "" : str(b.durationValue, "Einsatzdauer", 3);
  if (durationUnit !== "open" && (!/^\d+$/.test(durationValue) || +durationValue < 1 || +durationValue > 104)) bad("Einsatzdauer");
  const email = str(b.email, "E-Mail", 160), phone = str(b.phone, "Telefon", 40);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) bad("E-Mail");
  if (phone.replace(/\D/g, "").length < 6) bad("Telefon");
  if (b.consent !== true) throw new UserError("Bitte stimmen Sie der Verarbeitung Ihrer Angaben zu.");
  return {
    positions, location: str(b.location, "Einsatzort", 140), startAsap, start, durationUnit, durationValue,
    payment: pick(b.payment, "Zahlungsziel", INQUIRY_PAYMENT_DAYS), company: str(b.company, "Firmenname", 200),
    contact: str(b.contact, "Ansprechpartner", 120), email, phone, notes: str(b.notes, "Anmerkungen", 2000, false),
  };
}

export function saveInquiry(db: Db, body: unknown) {
  const data = read(body), at = now();
  db.prepare("INSERT INTO inquiries (id, created_at, data, next_at) VALUES (?, ?, ?, ?)").run(uid("inq_"), at, JSON.stringify(data), at);
}

export const listInquiries = (db: Db, deliveryOn: boolean): AdminInquiry[] =>
  (db.prepare("SELECT * FROM inquiries ORDER BY created_at DESC").all() as Row[]).map((r) => ({
    ...(JSON.parse(r.data) as Data), id: r.id, createdAt: r.created_at, handled: !!r.handled,
    delivery: {
      state: r.delivered_at ? "delivered" : !deliveryOn ? "off" : r.needs_check ? "check" : r.last_error ? "failing" : "waiting",
      attempts: r.attempts, lastError: r.last_error ?? undefined, deliveredAt: r.delivered_at ?? undefined, number: r.remote_id ?? undefined,
    },
  }));

/** The request never reached Google, so trying again cannot make a second row. */
const NEVER_SENT = ["ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN"];

/**
 * The script takes an enquiry in one step and does not recognise a repeated one. So it is sent again by itself only
 * when it surely was not saved: the script said no, or could not be reached. Otherwise a person looks in the sheet.
 */
export class InquiryDelivery {
  private busy = false;
  private cfg: Config; private db: Db;
  constructor(cfg: Config, db: Db) { this.cfg = cfg; this.db = db; }
  get on() { return !!this.cfg.inquiryScriptUrl; }

  async run(): Promise<void> {
    if (!this.on || this.busy) return;
    this.busy = true;
    try {
      for (;;) {
        const r = this.db.prepare("SELECT * FROM inquiries WHERE delivered_at IS NULL AND needs_check = 0 AND next_at <= ? ORDER BY next_at LIMIT 1").get(now()) as Row | undefined;
        if (!r) return;
        // The server stopped in the middle of sending this one.
        if (r.sending) await this.failed(r, "Odosielanie sa prerušilo. Pozri v tabuľke podľa názvu firmy.", true);
        else await this.send(r);
      }
    } finally { this.busy = false; }
  }

  /** `again` and `done` answer "is it in the sheet?", `retry` only skips the wait before the next attempt. */
  decide(id: string, how: "retry" | "again" | "done") {
    const sql = {
      retry: "UPDATE inquiries SET next_at = $now WHERE id = $id AND delivered_at IS NULL AND needs_check = 0",
      again: "UPDATE inquiries SET next_at = $now, attempts = 0, sending = 0, needs_check = 0, last_error = NULL WHERE id = $id AND needs_check = 1",
      done: "UPDATE inquiries SET delivered_at = $now, sending = 0, needs_check = 0, last_error = NULL WHERE id = $id AND needs_check = 1",
    }[how];
    if (!this.db.prepare(sql).run({ id, now: now() }).changes) throw new UserError("Stav dopytu sa medzitým zmenil. Obnov stránku.", 409);
  }

  private async send(r: Row) {
    r.attempts++;
    const next = new Date(Date.now() + Math.min(60, 2 ** (r.attempts - 1)) * 60_000).toISOString();
    this.db.prepare("UPDATE inquiries SET attempts = ?, next_at = ?, sending = 1 WHERE id = ?").run(r.attempts, next, r.id);
    let answer: { ok?: unknown; id?: unknown; error?: unknown } | undefined, problem = "Skript neodpovedal správne.";
    try {
      const res = await fetch(this.cfg.inquiryScriptUrl!, {
        method: "POST", signal: AbortSignal.timeout(120_000), headers: { "content-type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ website: "", ...(JSON.parse(r.data) as Data), consent: true }),
      });
      answer = JSON.parse(await res.text()) as typeof answer;
    } catch (e) {
      const code = ((e as Error).cause as { code?: string } | undefined)?.code ?? "";
      if (NEVER_SENT.includes(code)) return this.failed(r, "Skript je nedostupný.", false);
      if ((e as Error).name === "TimeoutError") problem = "Skript neodpovedal do 2 minút.";
    }
    if (answer?.ok === true) {
      this.db.prepare("UPDATE inquiries SET delivered_at = ?, sending = 0, last_error = NULL, remote_id = ? WHERE id = ?").run(now(), typeof answer.id === "string" ? answer.id : null, r.id);
    } else if (answer?.ok === false) await this.failed(r, `Skript hlási: ${String(answer.error || "neznáma chyba").slice(0, 300)}`, false);
    else await this.failed(r, `${problem} Pozri v tabuľke podľa názvu firmy, či tam dopyt je.`, true);
  }

  private async failed(r: Row, message: string, check: boolean) {
    this.db.prepare("UPDATE inquiries SET sending = 0, needs_check = ?, last_error = ? WHERE id = ?").run(check ? 1 : 0, message, r.id);
    console.error(`enquiry delivery: ${r.id} attempt ${r.attempts} failed: ${message}`);
    if (check || r.attempts === ALERT_AFTER) await notify(this.cfg, "Dopyt od firmy sa neuložil do Google tabuľky",
      check ? "Pri jednom dopyte treba pozrieť do Google tabuľky, či tam už je. Dopyt je bezpečne uložený na webe."
        : `Dopyt sa ani na ${ALERT_AFTER}. pokus nepodarilo poslať do Google tabuľky. Je bezpečne uložený na webe a skúšame ho posielať ďalej.`, INQUIRY_LINK);
  }
}
