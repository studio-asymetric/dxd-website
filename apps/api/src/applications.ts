import type { Application, DocumentKind } from "@dxd/contract";
import type { AdminApplication } from "@dxd/contract/admin.ts";
import { list, object, oneOf, text } from "./check.ts";
import type { Db } from "./db.ts";
import { cleanName, decode, detectType, MAX_TOTAL, type FileStore } from "./files.ts";
import { findJob } from "./jobs.ts";
import { daysAgo, now, uid, UserError } from "./util.ts";

const KINDS: Record<DocumentKind, string> = { cv: "Životopis", a1: "Formulár A1", tradeLicence: "Živnostenský list" };

/** The same limit as in DXD's Google script. */
const MAX_PER_KIND = 5;

export interface AppRow {
  id: string; created_at: string; job_id: string | null; job_title: string; job_ref: string; name: string; phone: string;
  profession: string; extra: string; consent_at: string; status: Application["status"]; admin_note: string;
}
export interface DocRow { id: string; application_id: string; kind: DocumentKind; file_name: string; mime: string; size: number }
interface DeliveryRow { application_id: string; attempts: number; last_error: string | null; delivered_at: string | null; remote_id: string | null; needs_check: number }

function readDocuments(b: Record<string, unknown>) {
  const raw = list(b.documents, "Dokumenty", 15, (d) => object(d, "Dokument"));
  // The short form of the first website version sent only a CV.
  if (!raw.length && b.cvBase64) raw.push({ kind: "cv", fileName: b.cvFileName, base64: b.cvBase64 });
  let total = 0;
  return raw.map((d) => {
    const kind = oneOf(d.kind, "Dokument", Object.keys(KINDS) as DocumentKind[]);
    const data = decode(d.base64, KINDS[kind]);
    total += data.length;
    if (total > MAX_TOTAL) throw new UserError("Všetky súbory spolu môžu mať najviac 20 MB.", 413);
    const type = detectType(data);
    if (!type) throw new UserError(`${KINDS[kind]}: prilož PDF, Word alebo fotku (JPG, PNG, HEIC).`);
    return { id: uid("doc_"), kind, data, mime: type.mime, fileName: cleanName(d.fileName, type.ext) };
  });
}

/** Saves the application with its documents. When this returns, everything is on disk. */
export function saveApplication(db: Db, files: FileStore, body: unknown): { id: string; jobRef: string } {
  const b = object(body);
  const name = text(b.name, "Meno a priezvisko", 120), phone = text(b.phone, "Telefón", 30), profession = text(b.profession, "Profesia", 80);
  if (phone.replace(/\D/g, "").length < 9) throw new UserError("Skontroluj telefónne číslo.");
  if (b.gdpr !== true) throw new UserError("Bez súhlasu so spracovaním údajov prihlášku nevieme prijať.");
  const jobId = text(b.jobId, "Ponuka", 60, false);
  const job = jobId ? findJob(db, jobId) : undefined;
  if (jobId && job?.status !== "approved") throw new UserError("Táto ponuka už nie je aktuálna. Prihlás sa podľa profesie vo všeobecnom formulári.", 409);
  const ico = text(b.ico, "IČO", 20, !!job).replace(/\s/g, "");
  if (ico && !/^\d{6,8}$/.test(ico)) throw new UserError("IČO má 6 až 8 číslic.");
  const docs = readDocuments(b);
  for (const k of Object.keys(KINDS) as DocumentKind[]) if (docs.filter((d) => d.kind === k).length > MAX_PER_KIND) throw new UserError(`${KINDS[k]}: najviac ${MAX_PER_KIND} súborov.`);
  if (job) {
    const missing = (Object.keys(KINDS) as DocumentKind[]).filter((k) => !docs.some((d) => d.kind === k)).map((k) => KINDS[k]);
    if (missing.length) throw new UserError(`Prilož ešte: ${missing.join(", ")}.`);
  }
  files.assertSpace();

  // Fields the short form does not ask for today are kept if a later form sends them.
  const extra = Object.fromEntries(["email", "languages", "earliestStart", "note"].map((k) => [k, text(b[k], k, 2000, false)]).concat([["ico", ico]]).filter(([, v]) => v));
  const id = uid("app_"), at = now();
  try {
    for (const d of docs) files.write(files.documents, d.id, d.data);
    db.transaction(() => {
      db.prepare("INSERT INTO applications (id, created_at, job_id, job_title, job_ref, name, phone, profession, extra, consent_at) VALUES (?,?,?,?,?,?,?,?,?,?)")
        .run(id, at, job?.id ?? null, job?.title ?? "Všeobecná prihláška", job?.ref ?? "", name, phone, profession, JSON.stringify(extra), at);
      for (const d of docs) db.prepare("INSERT INTO documents VALUES (?,?,?,?,?,?)").run(d.id, id, d.kind, d.fileName, d.mime, d.data.length);
      db.prepare("INSERT INTO deliveries (application_id, next_at) VALUES (?, ?)").run(id, at);
    })();
  } catch (e) {
    for (const d of docs) files.removeDocument(d.id);
    throw e;
  }
  return { id, jobRef: job?.ref ?? "" };
}

export const documentsOf = (db: Db, id: string) => db.prepare("SELECT * FROM documents WHERE application_id = ? ORDER BY rowid").all(id) as DocRow[];

export function listApplications(db: Db, deliveryOn: boolean): AdminApplication[] {
  const docs = Map.groupBy(db.prepare("SELECT * FROM documents ORDER BY rowid").all() as DocRow[], (d) => d.application_id);
  const deliveries = new Map((db.prepare("SELECT * FROM deliveries").all() as DeliveryRow[]).map((d) => [d.application_id, d]));
  return (db.prepare("SELECT * FROM applications ORDER BY created_at DESC").all() as AppRow[]).map((a) => {
    const d = deliveries.get(a.id);
    return {
      id: a.id, name: a.name, phone: a.phone, profession: a.profession, jobTitle: a.job_title, jobRef: a.job_ref, createdAt: a.created_at, status: a.status, adminNote: a.admin_note,
      documents: (docs.get(a.id) ?? []).map((x) => ({ id: x.id, kind: x.kind, fileName: x.file_name, size: x.size })),
      delivery: {
        state: d?.delivered_at ? "delivered" : !deliveryOn ? "off" : d?.needs_check ? "check" : d?.last_error ? "failing" : "waiting",
        attempts: d?.attempts ?? 0, lastError: d?.last_error ?? undefined, deliveredAt: d?.delivered_at ?? undefined, number: d?.remote_id ?? undefined,
      },
      ico: (JSON.parse(a.extra) as { ico?: string }).ico ?? "",
    };
  });
}

export function deleteApplication(db: Db, files: FileStore, id: string) {
  const docs = documentsOf(db, id);
  db.transaction(() => {
    if (!db.prepare("DELETE FROM applications WHERE id = ?").run(id).changes) throw new UserError("Prihláška sa nenašla.", 404);
    // Remembered so that the backup copies are removed too, once the older database copies are gone.
    for (const d of docs) db.prepare("INSERT OR IGNORE INTO deleted_documents VALUES (?, ?)").run(d.id, now());
  })();
  for (const d of docs) files.removeDocument(d.id);
}

export function deleteOld(db: Db, files: FileStore, days: number): number {
  const old = db.prepare("SELECT id FROM applications WHERE created_at < ?").all(daysAgo(days)) as { id: string }[];
  for (const a of old) deleteApplication(db, files, a.id);
  return old.length;
}
