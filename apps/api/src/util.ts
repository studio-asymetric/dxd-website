import { randomBytes } from "node:crypto";

export const uid = (prefix: string) => prefix + randomBytes(9).toString("base64url");
export const now = () => new Date().toISOString();
export const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
/** Today's date where DXD works, so an offer valid until the 18th disappears at midnight there, not in UTC. */
export const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Bratislava" });
export const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export const slugify = (s: string) => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** An error whose text may be shown to the person using the site. */
export class UserError extends Error {
  status: 400 | 401 | 403 | 404 | 409 | 413 | 429 | 503;
  constructor(message: string, status: UserError["status"] = 400) { super(message); this.status = status; }
}
