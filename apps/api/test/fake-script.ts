import { createServer, type Server } from "node:http";

/**
 * Stands in for DXD's Google script "DXD web – prihlášky": same steps, required fields, limits and answers,
 * with the sheet, Drive and mailbox in memory. Tests must never call the live script, because it writes to
 * DXD's sheet and sends real e-mails.
 */
const FORMS = {
  general: { required: ["name", "phone"], docs: { zivotopis: false, zivnost: false, a1: false, certifikaty: false } },
  job: { required: ["name", "phone", "project", "ico", "trade"], docs: { zivotopis: true, zivnost: true, a1: false, certifikaty: false } },
} as const;
const MIMES = ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
const MAX_LEN: Record<string, number> = { name: 120, phone: 40, email: 160, project: 160, ico: 20, trade: 80, notes: 2000 };

export type Fault = "refuse" | "html" | "lost-answer" | "other-script";
export class FakeScript {
  rows: { id: string; status: string; form: string; data: any; files: { type: string; b64: string }[] }[] = [];
  mails = 0;
  sessions = new Map<string, { key: string; form: keyof typeof FORMS; done: boolean }>();
  phones = new Map<string, number>();
  /** What to do wrong, by action, once each. "lost-answer" does the work and then breaks the connection. */
  faults: Partial<Record<"get" | "start" | "upload" | "finish", Fault>> = {};
  private server!: Server;
  url = "";

  async listen() {
    this.server = createServer((q, s) => {
      let body = "";
      q.on("data", (d) => (body += d)).on("end", () => {
        const req = q.method === "GET" ? { action: "get" } : JSON.parse(body);
        const fault = this.faults[req.action as "get"];
        delete this.faults[req.action as "get"];
        if (fault === "html") return s.end("<html>Google</html>");
        if (fault === "other-script") return s.end(JSON.stringify({ ok: true }));
        if (fault === "refuse") return s.end(JSON.stringify({ ok: false, error: "Server je zaneprázdnený, skúste to o chvíľu." }));
        let answer: object;
        try { answer = { ok: true, ...this.handle(req) }; } catch (e) { answer = { ok: false, error: (e as Error).message }; }
        if (fault === "lost-answer") return s.destroy();
        s.end(JSON.stringify(answer));
      });
    });
    await new Promise<void>((r) => this.server.listen(0, "127.0.0.1", r));
    this.url = `http://127.0.0.1:${(this.server.address() as { port: number }).port}/exec`;
  }
  close() { this.server.close(); }

  private handle(req: any): object {
    if (req.action === "get") return { forms: FORMS };
    if (req.action === "start") {
      const form = FORMS[req.form as keyof typeof FORMS], d = req.data;
      if (!form) throw new Error("Neznámy formulár.");
      const long = Object.keys(MAX_LEN).find((k) => String(d[k] ?? "").length > MAX_LEN[k]);
      if (long) throw new Error(`${long}: text je príliš dlhý.`);
      const missing = form.required.filter((k) => !d[k]);
      if (missing.length) throw new Error(`Vyplňte: ${missing.join(", ")}.`);
      const digits = d.phone.replace(/\D/g, "").slice(-9);
      if (digits.length < 9) throw new Error("Skontrolujte telefónne číslo.");
      if (d.ico && !/^\d{6,8}$/.test(d.ico)) throw new Error("IČO má 6 až 8 číslic.");
      if (d.consent !== true) throw new Error("Potvrďte spracovanie osobných údajov.");
      const used = this.phones.get(digits) ?? 0;
      if (used >= 5) throw new Error("Z tohto čísla už prišlo viac prihlášok.");
      this.phones.set(digits, used + 1);
      const id = `DXD-P-2026-${String(this.rows.length + 1).padStart(4, "0")}`, key = `key-${id}`;
      this.rows.push({ id, status: "Nahráva sa", form: req.form, data: d, files: [] });
      this.sessions.set(id, { key, form: req.form, done: false });
      return { id, key };
    }
    const s = this.sessions.get(req.id), row = this.rows.find((r) => r.id === req.id);
    if (!s || !row || s.key !== req.key) throw new Error("Prihláška vypršala. Vyplňte formulár znova.");
    if (req.action === "upload") {
      if (s.done) throw new Error("Prihláška je už odoslaná.");
      if (!(req.type in FORMS[s.form].docs)) throw new Error("Neznámy typ dokladu.");
      if (!MIMES.includes(req.mime)) throw new Error("Povolené sú PDF, Word a fotky.");
      row.files.push({ type: req.type, b64: req.b64 });
      return { n: row.files.filter((f) => f.type === req.type).length };
    }
    const missing = Object.entries(FORMS[s.form].docs).filter(([k, needed]) => needed && !row.files.some((f) => f.type === k));
    if (missing.length) throw new Error(`Chýba: ${missing.map(([k]) => k).join(", ")}.`);
    if (!s.done) { s.done = true; row.status = "Nový"; this.mails++; }
    return { id: req.id, confirmation: false };
  }
}
