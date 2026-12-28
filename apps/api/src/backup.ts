import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import type { Config } from "./config.ts";
import { setValue, type Db } from "./db.ts";
import type { FileStore } from "./files.ts";
import { daysAgo, now, today } from "./util.ts";

/**
 * One dated copy of the database per day, plus one shared copy of every document and photo (they never change).
 * After BACKUP_KEEP_DAYS an old database copy goes, and with it the copies of documents deleted before then.
 */
export async function backup(cfg: Config, db: Db, files: FileStore): Promise<string> {
  mkdirSync(cfg.backupDir, { recursive: true, mode: 0o700 });
  const target = join(cfg.backupDir, `dxd-${today()}.sqlite`), tmp = `${target}.tmp`;
  rmSync(tmp, { force: true });
  await db.backup(tmp);
  renameSync(tmp, target);

  for (const [name, from] of [["documents", files.documents], ["media", files.media]] as const) {
    const to = join(cfg.backupDir, name);
    mkdirSync(to, { recursive: true, mode: 0o700 });
    for (const f of readdirSync(from)) {
      if (f.endsWith(".tmp") || existsSync(join(to, f))) continue;
      copyFileSync(join(from, f), join(to, `${f}.tmp`));
      renameSync(join(to, `${f}.tmp`), join(to, f));
    }
  }

  const limit = daysAgo(cfg.backupKeepDays);
  for (const f of readdirSync(cfg.backupDir)) {
    const day = /^dxd-(\d{4}-\d{2}-\d{2})\.sqlite$/.exec(f)?.[1];
    if (day && day < limit.slice(0, 10)) rmSync(join(cfg.backupDir, f));
  }
  for (const { id } of db.prepare("SELECT id FROM deleted_documents WHERE deleted_at < ?").all(limit) as { id: string }[]) {
    rmSync(join(cfg.backupDir, "documents", id), { force: true });
    db.prepare("DELETE FROM deleted_documents WHERE id = ?").run(id);
  }
  setValue(db, "lastBackupAt", now());
  return target;
}
