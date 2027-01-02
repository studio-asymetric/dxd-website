import { mkdirSync } from "node:fs";
import { join } from "node:path";
import Database from "better-sqlite3";
import type { EditableSettings } from "@dxd/contract/admin.ts";
import { DEFAULT_SETTINGS, FIRST_OFFER, FIRST_REFERENCES } from "./catalog.ts";

export type Db = Database.Database;

/** Each entry runs once, in order. Never edit one that has been deployed, add a new one. */
const MIGRATIONS = [
  `CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
   CREATE TABLE jobs (
     seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, slug TEXT UNIQUE,
     status TEXT NOT NULL, valid_until TEXT, data TEXT NOT NULL
   );
   CREATE TABLE refs (id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL);
   CREATE TABLE applications (
     id TEXT PRIMARY KEY, created_at TEXT NOT NULL, job_id TEXT, job_title TEXT NOT NULL, job_ref TEXT NOT NULL,
     name TEXT NOT NULL, phone TEXT NOT NULL, profession TEXT NOT NULL, extra TEXT NOT NULL,
     consent_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', admin_note TEXT NOT NULL DEFAULT ''
   );
   CREATE INDEX applications_created ON applications(created_at);
   CREATE TABLE documents (
     id TEXT PRIMARY KEY, application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
     kind TEXT NOT NULL, file_name TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL
   );
   CREATE INDEX documents_application ON documents(application_id);
   CREATE TABLE deliveries (
     application_id TEXT PRIMARY KEY REFERENCES applications(id) ON DELETE CASCADE,
     attempts INTEGER NOT NULL DEFAULT 0, next_at TEXT NOT NULL, last_error TEXT, delivered_at TEXT,
     start_sent INTEGER NOT NULL DEFAULT 0, remote_id TEXT, remote_key TEXT, uploaded TEXT NOT NULL DEFAULT '[]', needs_check INTEGER NOT NULL DEFAULT 0
   );
   CREATE TABLE deleted_documents (id TEXT PRIMARY KEY, deleted_at TEXT NOT NULL);
   CREATE TABLE users (
     id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, role TEXT NOT NULL,
     password TEXT NOT NULL, totp_secret TEXT, totp_confirmed INTEGER NOT NULL DEFAULT 0,
     totp_last_step INTEGER NOT NULL DEFAULT 0, last_login_at TEXT
   );
   CREATE TABLE sessions (
     token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     verified INTEGER NOT NULL DEFAULT 0, tries INTEGER NOT NULL DEFAULT 0, expires_at TEXT NOT NULL
   );`,
  `ALTER TABLE deliveries DROP COLUMN start_sent;
   ALTER TABLE deliveries ADD COLUMN started_at TEXT;`,
  `CREATE TABLE inquiries (
     id TEXT PRIMARY KEY, created_at TEXT NOT NULL, data TEXT NOT NULL, handled INTEGER NOT NULL DEFAULT 0,
     attempts INTEGER NOT NULL DEFAULT 0, next_at TEXT NOT NULL, sending INTEGER NOT NULL DEFAULT 0, needs_check INTEGER NOT NULL DEFAULT 0,
     last_error TEXT, delivered_at TEXT, remote_id TEXT
   );`,
];

export function openDb(dataDir: string): Db {
  mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  const db = new Database(join(dataDir, "dxd.sqlite"));
  db.pragma("journal_mode = WAL");
  // FULL: an application is on disk before the person sees "Ďakujeme", even if the server loses power.
  db.pragma("synchronous = FULL");
  db.pragma("foreign_keys = ON");
  // Overwrite deleted rows, so a deleted applicant's data does not stay in the file.
  db.pragma("secure_delete = ON");
  const version = db.pragma("user_version", { simple: true }) as number;
  for (let v = version; v < MIGRATIONS.length; v++) {
    db.transaction(() => {
      db.exec(MIGRATIONS[v]);
      if (v === 0) {
        FIRST_REFERENCES.forEach((r, i) => db.prepare("INSERT INTO refs VALUES (?, ?, ?)").run(r.id, i, JSON.stringify(r)));
        const { id, slug, status, validUntil } = FIRST_OFFER;
        db.prepare("INSERT INTO jobs (id, slug, status, valid_until, data) VALUES (?, ?, ?, ?, ?)").run(id, slug, status, validUntil ?? null, JSON.stringify(FIRST_OFFER));
      }
      db.pragma(`user_version = ${v + 1}`);
    })();
  }
  return db;
}

export function getSettings(db: Db): EditableSettings {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'site'").get() as { value: string } | undefined;
  return { ...DEFAULT_SETTINGS, ...(row ? JSON.parse(row.value) : {}) };
}
export function setValue(db: Db, key: string, value: unknown) {
  db.prepare("INSERT INTO settings VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, JSON.stringify(value));
}
export function getValue<T>(db: Db, key: string): T | null {
  const row = db.prepare("SELECT value FROM settings WHERE key = ?").get(key) as { value: string } | undefined;
  return row ? (JSON.parse(row.value) as T) : null;
}
