import type { Config } from "./config.ts";
import type { Db } from "./db.ts";
import type { FileStore } from "./files.ts";
import { documentsOf, type AppRow } from "./applications.ts";
import { notify } from "./mail.ts";
import { now } from "./util.ts";

/**
 * Hands each saved application to a Google Apps Script web app, which adds a row to the sheet and makes
 * the applicant's Drive folder. The application is already stored here, so a failed attempt only means
 * a later one: after 1, 2, 4 ... minutes, then every hour, for as long as it takes.
 */
const ALERT_AFTER = 5;

/** The one place that knows the script's format. Change it here if DXD keeps its own script. */
export function buildPayload(db: Db, files: FileStore, a: AppRow, secret: string) {
  return {
    secret, applicationId: a.id, createdAt: a.created_at, name: a.name, phone: a.phone, profession: a.profession,
    jobTitle: a.job_title, jobRef: a.job_ref, ...(JSON.parse(a.extra) as Record<string, string>),
    files: documentsOf(db, a.id).map((d) => ({ kind: d.kind, name: d.file_name, mimeType: d.mime, base64: files.readDocument(d.id).toString("base64") })),
  };
}

export class Delivery {
  private busy = false;
  private cfg: Config; private db: Db; private files: FileStore;
  constructor(cfg: Config, db: Db, files: FileStore) { this.cfg = cfg; this.db = db; this.files = files; }
  get on() { return !!this.cfg.appsScript; }

  /** Sends everything that is due, one at a time. Safe to call at any moment. */
  async run(): Promise<void> {
    if (!this.cfg.appsScript || this.busy) return;
    this.busy = true;
    try {
      for (;;) {
        const due = this.db.prepare(`SELECT a.*, d.attempts FROM deliveries d JOIN applications a ON a.id = d.application_id
          WHERE d.delivered_at IS NULL AND d.next_at <= ? ORDER BY d.next_at LIMIT 1`).get(now()) as (AppRow & { attempts: number }) | undefined;
        if (!due) return;
        await this.send(due, due.attempts + 1);
      }
    } finally { this.busy = false; }
  }

  retryNow(id: string) {
    this.db.prepare("UPDATE deliveries SET next_at = ? WHERE application_id = ? AND delivered_at IS NULL").run(now(), id);
  }

  private async send(a: AppRow, attempt: number) {
    const { url, secret } = this.cfg.appsScript!;
    // Booked before trying, so a crash in the middle cannot turn into a tight loop.
    const next = new Date(Date.now() + Math.min(60, 2 ** (attempt - 1)) * 60_000).toISOString();
    this.db.prepare("UPDATE deliveries SET attempts = ?, next_at = ? WHERE application_id = ?").run(attempt, next, a.id);
    try {
      const r = await fetch(url, {
        method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(120_000),
        body: JSON.stringify(buildPayload(this.db, this.files, a, secret)),
      });
      const body = await r.text();
      // Apps Script answers 200 with an HTML page when it fails, so only an explicit ok counts.
      let answer: { ok?: boolean; error?: string; folderUrl?: string } = {};
      try { answer = JSON.parse(body); } catch { throw new Error(`Skript neodpovedal správne (HTTP ${r.status}).`); }
      if (answer.ok !== true) throw new Error(`Skript hlási chybu: ${String(answer.error ?? `HTTP ${r.status}`).slice(0, 300)}`);
      const folder = typeof answer.folderUrl === "string" && answer.folderUrl.startsWith("https://drive.google.com/") ? answer.folderUrl : null;
      this.db.prepare("UPDATE deliveries SET delivered_at = ?, last_error = NULL, folder_url = ? WHERE application_id = ?").run(now(), folder, a.id);
    } catch (e) {
      const message = (e as Error).name === "TimeoutError" ? "Skript neodpovedal do 2 minút." : (e as Error).message;
      this.db.prepare("UPDATE deliveries SET last_error = ? WHERE application_id = ?").run(message, a.id);
      console.error(`delivery: ${a.id} attempt ${attempt} failed: ${message}`);
      if (attempt === ALERT_AFTER) await notify(this.cfg, "Prihláška sa neuložila na Drive", `Prihlášku sa ani na ${ALERT_AFTER}. pokus nepodarilo poslať do Google tabuľky. Je bezpečne uložená na webe a skúšame ju posielať ďalej.`);
    }
  }
}
