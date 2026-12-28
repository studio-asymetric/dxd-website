import type { DocumentKind } from "@dxd/contract";
import { documentsOf, type AppRow } from "./applications.ts";
import type { Config } from "./config.ts";
import type { Db } from "./db.ts";
import type { FileStore } from "./files.ts";
import { notify } from "./mail.ts";
import { now, UserError } from "./util.ts";

/**
 * Passes each saved application to DXD's registration script. The part of it that serves this site is Web.gs in
 * their Apps Script project, chosen by `form`:
 *   start  → makes the row and the Drive folder, returns { id, key }
 *   upload → adds one document to the folder
 *   finish → marks the row "Nový" and e-mails DXD
 *
 * Progress is stored after every step, so a later attempt continues instead of starting over. A step whose answer
 * got lost is simply repeated: the script recognises `ref` and `file` and does nothing twice. It remembers them for
 * two days. After that a person has to look whether the row exists. Failures repeat after 1, 2, 4 ... minutes, then hourly.
 */
const ALERT_AFTER = 5;
/** The script remembers an unfinished application for 48 hours. */
const REMEMBERED_MS = 47 * 3_600_000;
const TYPES: Record<DocumentKind, string> = { cv: "zivotopis", a1: "a1", tradeLicence: "zivnost" };

interface Due extends AppRow { attempts: number; started_at: string | null; remote_id: string | null; remote_key: string | null; uploaded: string }
interface Answer { ok: boolean; error?: string; id?: string; key?: string; forms?: string[] }

const formOf = (a: AppRow) => (a.job_id ? "job" : "general");

/** The script answered and said no. Anything else that goes wrong leaves open whether it did the work. */
class Refused extends Error {}
class NeedsCheck extends Error {}

export class Delivery {
  private busy = false;
  private cfg: Config; private db: Db; private files: FileStore;
  constructor(cfg: Config, db: Db, files: FileStore) { this.cfg = cfg; this.db = db; this.files = files; }
  get on() { return !!this.cfg.appsScriptUrl; }

  /** Sends everything that is due, one at a time. Safe to call at any moment. */
  async run(): Promise<void> {
    if (!this.on || this.busy) return;
    this.busy = true;
    try {
      for (;;) {
        const due = this.db.prepare(`SELECT a.*, d.attempts, d.started_at, d.remote_id, d.remote_key, d.uploaded FROM deliveries d JOIN applications a ON a.id = d.application_id
          WHERE d.delivered_at IS NULL AND d.needs_check = 0 AND d.next_at <= ? ORDER BY d.next_at LIMIT 1`).get(now()) as Due | undefined;
        if (!due) return;
        await this.attempt(due, due.attempts + 1);
      }
    } finally { this.busy = false; }
  }

  retryNow(id: string) {
    this.db.prepare("UPDATE deliveries SET next_at = ? WHERE application_id = ? AND delivered_at IS NULL AND needs_check = 0").run(now(), id);
  }
  /** A person looked in the sheet: it is there complete, or it should be sent as a new one. */
  resolve(id: string, how: "again" | "done") {
    const changed = how === "done"
      ? this.db.prepare("UPDATE deliveries SET delivered_at = ?, needs_check = 0, last_error = NULL, remote_key = NULL WHERE application_id = ? AND needs_check = 1").run(now(), id)
      : this.db.prepare("UPDATE deliveries SET next_at = ?, attempts = 0, needs_check = 0, last_error = NULL, started_at = NULL, remote_id = NULL, remote_key = NULL, uploaded = '[]' WHERE application_id = ? AND needs_check = 1").run(now(), id);
    if (!changed.changes) throw new UserError("Stav prihlášky sa medzitým zmenil. Obnov stránku.", 409);
  }

  private set(id: string, column: "started_at" | "last_error" | "needs_check" | "uploaded", value: string | number) {
    this.db.prepare(`UPDATE deliveries SET ${column} = ? WHERE application_id = ?`).run(value, id);
  }

  private async attempt(a: Due, attempt: number) {
    // Booked before trying, so a crash in the middle cannot turn into a tight loop.
    const next = new Date(Date.now() + Math.min(60, 2 ** (attempt - 1)) * 60_000).toISOString();
    this.db.prepare("UPDATE deliveries SET attempts = ?, next_at = ? WHERE application_id = ?").run(attempt, next, a.id);
    try {
      await this.send(a);
      this.db.prepare("UPDATE deliveries SET delivered_at = ?, last_error = NULL, remote_key = NULL WHERE application_id = ?").run(now(), a.id);
    } catch (e) {
      const message = (e as Error).message;
      this.set(a.id, "last_error", message);
      const check = e instanceof NeedsCheck;
      if (check) this.set(a.id, "needs_check", 1);
      console.error(`delivery: ${a.id} attempt ${attempt} failed: ${message}`);
      if (check || attempt === ALERT_AFTER) await notify(this.cfg, "Prihláška sa neuložila do Google tabuľky",
        check ? "Pri jednej prihláške treba pozrieť do Google tabuľky, či tam už je. Prihláška je bezpečne uložená na webe."
          : `Prihlášku sa ani na ${ALERT_AFTER}. pokus nepodarilo poslať do Google tabuľky. Je bezpečne uložená na webe a skúšame ju posielať ďalej.`);
    }
  }

  private async send(a: Due) {
    let id = a.remote_id, key = a.remote_key;
    if (!id || !key) {
      if (a.started_at && Date.now() - +new Date(a.started_at) > REMEMBERED_MS) throw new NeedsCheck("Nevieme, či skript prihlášku založil. Pozri v tabuľke podľa mena.");
      ({ id, key } = await this.start(a));
    }

    const uploaded = JSON.parse(a.uploaded) as string[];
    try {
      for (const d of documentsOf(this.db, a.id)) {
        if (uploaded.includes(d.id)) continue;
        await this.post({ form: formOf(a), action: "upload", file: d.id, id, key, type: TYPES[d.kind], name: d.file_name, mime: d.mime, b64: this.files.readDocument(d.id).toString("base64") });
        uploaded.push(d.id);
        this.set(a.id, "uploaded", JSON.stringify(uploaded));
      }
      await this.post({ form: formOf(a), action: "finish", id, key });
    } catch (e) {
      // The script has forgotten it. Going on would need a second row.
      if (e instanceof Refused && e.message.includes("vypršala")) throw new NeedsCheck(`Odosielanie sa prerušilo. Pozri v tabuľke číslo ${id}.`);
      throw e;
    }
  }

  private async start(a: Due): Promise<{ id: string; key: string }> {
    const form = formOf(a);
    // Writes nothing. A wrong address, or a script without Web.gs, shows here.
    const info = await this.call({ form, action: "info" });
    if (!info.ok || !info.forms?.includes(form)) throw new Error("Skript na tejto adrese ešte nevie prijať prihlášky z webu.");
    const extra = JSON.parse(a.extra) as Record<string, string>;
    const startedAt = a.started_at ?? now();
    this.set(a.id, "started_at", startedAt);
    const r = await this.post({
      form, action: "start",
      // Sending it as a new one gets a new time, and so a new row.
      ref: `${a.id}-${+new Date(startedAt)}`,
      data: {
        name: a.name, phone: a.phone, email: extra.email, ico: extra.ico, trade: a.profession, notes: extra.note, consent: true,
        project: a.job_id ? `${a.job_ref} ${a.job_title}`.slice(0, 160) : "",
      },
    });
    if (typeof r.id !== "string" || typeof r.key !== "string") throw new Error("Skript nevrátil číslo prihlášky.");
    this.db.prepare("UPDATE deliveries SET remote_id = ?, remote_key = ? WHERE application_id = ?").run(r.id, r.key, a.id);
    return { id: r.id, key: r.key };
  }

  private async post(body: object): Promise<Answer> {
    const r = await this.call(body);
    if (!r.ok) throw new Refused(`Skript hlási: ${String(r.error ?? "neznáma chyba").slice(0, 300)}`);
    return r;
  }
  private async call(body: object): Promise<Answer> {
    let r: Response, text: string;
    try {
      r = await fetch(this.cfg.appsScriptUrl!, {
        signal: AbortSignal.timeout(120_000),
        method: "POST", headers: { "content-type": "text/plain;charset=utf-8" }, body: JSON.stringify(body),
      });
      text = await r.text();
    } catch (e) { throw new Error((e as Error).name === "TimeoutError" ? "Skript neodpovedal do 2 minút." : "Skript je nedostupný."); }
    // Apps Script reports its own failures as a web page, often with status 200.
    try {
      const answer = JSON.parse(text) as Answer;
      if (typeof answer?.ok === "boolean") return answer;
    } catch { /* not JSON */ }
    throw new Error(`Skript neodpovedal správne (HTTP ${r.status}).`);
  }
}
