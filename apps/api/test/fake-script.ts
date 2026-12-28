import { createServer, type Server } from "node:http";

/**
 * Stands in for the part of DXD's registration script that serves this site (Web.gs): same steps, required fields, limits and answers,
 * with the sheet, Drive and mailbox in memory. Tests must never call the live script, because it writes to
 * DXD's sheet and sends real e-mails.
 */
const FORMS = {
  general: { required: ["name", "phone"], docs: [] },
  job: { required: ["name", "phone", "ico", "project"], docs: ["zivotopis", "zivnost", "a1"] },
};
const PHOTO_OR_PDF = /^(image\/[\w.+-]+|application\/pdf)$/, WORD = /msword|wordprocessingml/;

export type Fault = "refuse" | "html" | "lost-answer" | "other-script";
export class FakeScript {
  rows: { id: string; status: string; form: string; data: any; files: { id: string; type: string; b64: string }[] }[] = [];
  mails = 0;
  sessions = new Map<string, { id: string; key: string; form: keyof typeof FORMS; done: boolean }>();
  phones = new Map<string, number>();
  /** What to do wrong, by action, once each. "lost-answer" does the work and then breaks the connection. */
  faults: Partial<Record<"info" | "start" | "upload" | "finish", Fault>> = {};
  private server!: Server;
  url = "";

  async listen() {
    this.server = createServer((q, s) => {
      let body = "";
      q.on("data", (d) => (body += d)).on("end", () => {
        const req = JSON.parse(body);
        const fault = this.faults[req.action as "info"];
        delete this.faults[req.action as "info"];
        if (fault === "html") return s.end("<html>Google</html>");
        if (fault === "other-script") return s.end(JSON.stringify({ ok: false, error: "Neplatná požiadavka." }));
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
    const form = FORMS[req.form as keyof typeof FORMS];
    if (!form) throw new Error("Neznámy formulár.");
    if (req.action === "info") return { forms: Object.keys(FORMS) };
    if (req.action === "start") {
      const d = req.data, missing = form.required.filter((k) => !d[k]);
      if (missing.length) throw new Error(`Vyplňte: ${missing.join(", ")}.`);
      if (d.ico && !/^\d{6,8}$/.test(d.ico)) throw new Error("IČO má 6 až 8 číslic.");
      if (d.consent !== true) throw new Error("Bez súhlasu so spracovaním údajov registráciu nevieme prijať.");
      const known = this.sessions.get(req.ref);
      if (known) return { id: known.id, key: known.key };
      const digits = d.phone.replace(/\D/g, ""), used = this.phones.get(digits) ?? 0;
      if (used >= 3) throw new Error("Z tohto telefónneho čísla už prišlo viac registrácií.");
      this.phones.set(digits, used + 1);
      const id = `DXD-Z-2026-${String(this.rows.length + 1).padStart(4, "0")}`, key = `key-${id}`;
      this.rows.push({ id, status: "Nahráva sa", form: req.form, data: d, files: [] });
      this.sessions.set(req.ref, { id, key, form: req.form, done: false });
      return { id, key };
    }
    const s = [...this.sessions.values()].find((x) => x.id === req.id && x.key === req.key), row = this.rows.find((r) => r.id === req.id);
    if (!s || !row) throw new Error("Platnosť registrácie vypršala. Obnovte stránku a skúste to znova.");
    if (req.action === "upload") {
      if (row.files.some((f) => f.id === req.file)) return {};
      if (!PHOTO_OR_PDF.test(req.mime) && !(req.type === "zivotopis" && WORD.test(req.mime))) throw new Error("Povolené sú len fotky a PDF.");
      row.files.push({ id: req.file, type: req.type, b64: req.b64 });
      return {};
    }
    const missing = form.docs.filter((k) => !row.files.some((f) => f.type === k));
    if (missing.length) throw new Error(`Chýba povinný doklad: ${missing.join(", ")}.`);
    if (!s.done) { s.done = true; row.status = "Nový"; this.mails++; }
    return { id: req.id };
  }
}
