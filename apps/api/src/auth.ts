import { createHash, createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { AdminUser } from "@dxd/contract";
import type { LoginResult, Role } from "@dxd/contract/admin.ts";
import QRCode from "qrcode";
import type { Db } from "./db.ts";
import { now, uid, UserError } from "./util.ts";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number, opts: object) => Promise<Buffer>;
const COST = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const MIN_PASSWORD = 12;
export const SESSION_HOURS = 12;
const CHALLENGE_MINUTES = 10;
const MAX_CODE_TRIES = 5;

export async function hashPassword(pw: string) {
  if (pw.length < MIN_PASSWORD || pw.length > 200) throw new UserError(`Heslo musí mať aspoň ${MIN_PASSWORD} znakov.`);
  const salt = randomBytes(16);
  return `${salt.toString("base64")}.${(await scrypt(pw, salt, 32, COST)).toString("base64")}`;
}
async function checkPassword(pw: string, stored: string) {
  const [salt, hash] = stored.split(".").map((x) => Buffer.from(x, "base64"));
  return timingSafeEqual(await scrypt(pw.slice(0, 200), salt, 32, COST), hash);
}
/** Compared when the e-mail is unknown, so the answer takes equally long either way. */
const DUMMY = await hashPassword(randomBytes(16).toString("hex"));

// ---------- 6-digit codes (TOTP, RFC 6238), as used by Google Authenticator and others ----------
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const newSecret = () => [...randomBytes(32)].map((b) => B32[b & 31]).join("");
function fromBase32(s: string) {
  const bits = [...s].map((c) => B32.indexOf(c).toString(2).padStart(5, "0")).join("");
  return Buffer.from(bits.match(/.{8}/g)!.map((x) => parseInt(x, 2)));
}
export const currentStep = () => Math.floor(Date.now() / 30_000);
export function totp(secret: string, step: number) {
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(step));
  const h = createHmac("sha1", fromBase32(secret)).update(msg).digest();
  return String((h.readUInt32BE(h[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

interface UserRow { id: string; name: string; email: string; role: Role; password: string; totp_secret: string | null; totp_confirmed: number; totp_last_step: number; last_login_at: string | null }
const toUser = (u: UserRow): AdminUser => ({ id: u.id, name: u.name, email: u.email, role: u.role, twoFactor: !!u.totp_confirmed, lastLoginAt: u.last_login_at });
const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const cleanEmail = (e: string) => e.trim().toLowerCase();

export class Auth {
  private db: Db;
  constructor(db: Db) { this.db = db; }

  users = () => (this.db.prepare("SELECT * FROM users ORDER BY name").all() as UserRow[]).map(toUser);
  private row = (id: string) => this.db.prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;

  async addUser(name: string, email: string, role: Role, password: string): Promise<AdminUser> {
    const hash = await hashPassword(password), id = uid("u_");
    if (this.db.prepare("SELECT 1 FROM users WHERE email = ?").get(cleanEmail(email))) throw new UserError("Používateľ s týmto e-mailom už existuje.", 409);
    this.db.prepare("INSERT INTO users (id, name, email, role, password) VALUES (?,?,?,?,?)").run(id, name, cleanEmail(email), role, hash);
    return toUser(this.row(id)!);
  }
  /** New password and new code setup, and every open session ends. For a lost phone or password. */
  async resetLogin(id: string, password: string) {
    const hash = await hashPassword(password);
    this.db.transaction(() => {
      if (!this.db.prepare("UPDATE users SET password = ?, totp_secret = NULL, totp_confirmed = 0, totp_last_step = 0 WHERE id = ?").run(hash, id).changes) throw new UserError("Používateľ sa nenašiel.", 404);
      this.db.prepare("DELETE FROM sessions WHERE user_id = ?").run(id);
    })();
  }
  async changePassword(id: string, current: string, next: string, keepToken: string) {
    if (!(await checkPassword(current, this.row(id)!.password))) throw new UserError("Súčasné heslo nesedí.");
    const hash = await hashPassword(next);
    this.db.prepare("UPDATE users SET password = ? WHERE id = ?").run(hash, id);
    this.db.prepare("DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?").run(id, digest(keepToken));
  }
  removeUser(id: string) {
    const u = this.row(id);
    if (!u) throw new UserError("Používateľ sa nenašiel.", 404);
    const owners = (this.db.prepare("SELECT COUNT(*) n FROM users WHERE role = 'owner'").get() as { n: number }).n;
    if (u.role === "owner" && owners === 1) throw new UserError("Posledného vlastníka nemožno odstrániť.");
    this.db.prepare("DELETE FROM users WHERE id = ?").run(id);
  }

  /** First step. The session it opens can do nothing until the code is confirmed. */
  async login(email: string, password: string): Promise<{ token: string; result: LoginResult }> {
    const u = this.db.prepare("SELECT * FROM users WHERE email = ?").get(cleanEmail(email)) as UserRow | undefined;
    const ok = await checkPassword(password, u?.password ?? DUMMY);
    if (!u || !ok) throw new UserError("Nesprávny e-mail alebo heslo.", 401);
    const token = randomBytes(32).toString("base64url");
    this.db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(now());
    this.db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?,?,?)").run(digest(token), u.id, new Date(Date.now() + CHALLENGE_MINUTES * 60_000).toISOString());
    if (u.totp_confirmed) return { token, result: { step: "code" } };
    const secret = newSecret();
    this.db.prepare("UPDATE users SET totp_secret = ? WHERE id = ?").run(secret, u.id);
    const uri = `otpauth://totp/${encodeURIComponent(`DXD:${u.email}`)}?secret=${secret}&issuer=DXD`;
    return { token, result: { step: "setup", setup: { secret, qrSvg: await QRCode.toString(uri, { type: "svg", margin: 1 }) } } };
  }

  /** Second step. Returns a fresh token, so the one from before the code is worthless. */
  verify(token: string, code: string): { token: string; user: AdminUser } {
    const s = this.db.prepare("SELECT * FROM sessions WHERE token_hash = ? AND verified = 0 AND expires_at > ?").get(digest(token), now()) as { user_id: string; tries: number } | undefined;
    const u = s && this.row(s.user_id);
    if (!s || !u?.totp_secret) throw new UserError("Prihlásenie vypršalo, začni znova.", 401);
    if (s.tries >= MAX_CODE_TRIES) { this.logout(token); throw new UserError("Príliš veľa pokusov, prihlás sa znova.", 401); }
    this.db.prepare("UPDATE sessions SET tries = tries + 1 WHERE token_hash = ?").run(digest(token));
    const t = currentStep();
    // One step either side covers a phone clock that is a little off. A used code does not work twice.
    const step = [t, t - 1, t + 1].find((x) => x > u.totp_last_step && totp(u.totp_secret!, x) === code.replace(/\s/g, ""));
    if (step === undefined) throw new UserError("Nesprávny kód. Skús ďalší, ktorý aplikácia ukáže.", 401);
    const fresh = randomBytes(32).toString("base64url");
    this.db.transaction(() => {
      this.db.prepare("UPDATE users SET totp_confirmed = 1, totp_last_step = ?, last_login_at = ? WHERE id = ?").run(step, now(), u.id);
      this.db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(digest(token));
      this.db.prepare("INSERT INTO sessions (token_hash, user_id, verified, expires_at) VALUES (?,?,1,?)").run(digest(fresh), u.id, new Date(Date.now() + SESSION_HOURS * 3_600_000).toISOString());
    })();
    return { token: fresh, user: toUser(this.row(u.id)!) };
  }

  user(token: string | undefined): AdminUser | null {
    if (!token) return null;
    const s = this.db.prepare("SELECT user_id FROM sessions WHERE token_hash = ? AND verified = 1 AND expires_at > ?").get(digest(token), now()) as { user_id: string } | undefined;
    const u = s && this.row(s.user_id);
    return u ? toUser(u) : null;
  }
  logout(token: string) { this.db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(digest(token)); }
}
