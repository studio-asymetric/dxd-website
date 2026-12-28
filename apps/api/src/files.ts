import { mkdirSync, readFileSync, renameSync, rmSync, statfsSync, writeFileSync, openSync, fsyncSync, closeSync } from "node:fs";
import { join } from "node:path";
import { UserError } from "./util.ts";

export const MAX_FILE = 10 * 1024 * 1024;
export const MAX_TOTAL = 20 * 1024 * 1024;
/** Stop taking files before the disk is full, so the database can still write. */
const MIN_FREE_MB = 500;

const ascii = (b: Buffer, from: number, to: number) => b.subarray(from, to).toString("latin1");
/** The type is read from the content, because a file name can claim anything. */
export function detectType(b: Buffer): { mime: string; ext: string; image: boolean } | null {
  if (ascii(b, 0, 5) === "%PDF-") return { mime: "application/pdf", ext: "pdf", image: false };
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", ext: "jpg", image: true };
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: "image/png", ext: "png", image: true };
  if (ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP") return { mime: "image/webp", ext: "webp", image: true };
  if (ascii(b, 4, 8) === "ftyp" && /^(heic|heix|heim|heis|hevc|mif1|msf1)$/.test(ascii(b, 8, 12))) return { mime: "image/heic", ext: "heic", image: false };
  if (b.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))) return { mime: "application/msword", ext: "doc", image: false };
  // A .docx is a zip whose folder "word/" appears by name in its directory.
  if (ascii(b, 0, 4) === "PK\u0003\u0004" && b.includes("word/")) return { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ext: "docx", image: false };
  return null;
}

export function decode(base64: unknown, label: string): Buffer {
  if (typeof base64 !== "string" || !base64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) throw new UserError(`${label}: súbor sa nepodarilo prečítať. Skús ho vybrať znova.`);
  const b = Buffer.from(base64, "base64");
  if (b.length > MAX_FILE) throw new UserError(`${label}: súbor môže mať najviac 10 MB.`, 413);
  return b;
}

/** Keep the person's file name readable, but safe in any folder and with the ending that matches the content. */
export function cleanName(name: unknown, ext: string): string {
  const base = (typeof name === "string" ? name : "").split(/[/\\]/).pop()!.replace(/\.[A-Za-z0-9]{1,5}$/, "").replace(/[\u0000-\u001f<>:"|?*]/g, "").trim().replace(/^\.+/, "").slice(0, 80);
  return `${base || "dokument"}.${ext}`;
}

/** Documents live outside anything the web server can reach; only a signed-in admin gets them through the API. */
export class FileStore {
  readonly documents: string;
  readonly media: string;
  readonly root: string;
  constructor(dataDir: string) {
    this.root = dataDir;
    this.documents = join(dataDir, "documents");
    this.media = join(dataDir, "media");
    for (const d of [this.documents, this.media]) mkdirSync(d, { recursive: true, mode: 0o700 });
  }
  freeMb() { const s = statfsSync(this.root); return Math.floor((s.bavail * s.bsize) / 1024 / 1024); }
  assertSpace() { if (this.freeMb() < MIN_FREE_MB) throw new UserError("Prihlášku teraz nevieme prijať. Zavolaj nám, prosím.", 503); }
  /** Written fully and flushed before it gets its name, so a crash never leaves half a document. */
  write(dir: string, id: string, data: Buffer) {
    const path = join(dir, id), tmp = `${path}.tmp`;
    writeFileSync(tmp, data, { mode: 0o600 });
    const fd = openSync(tmp, "r"); fsyncSync(fd); closeSync(fd);
    renameSync(tmp, path);
  }
  readDocument(id: string) { return readFileSync(join(this.documents, id)); }
  removeDocument(id: string) { rmSync(join(this.documents, id), { force: true }); }
}
