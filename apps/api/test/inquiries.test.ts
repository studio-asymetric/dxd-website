import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, beforeEach, test } from "node:test";
import { createApp } from "../src/app.ts";
import { Auth } from "../src/auth.ts";
import { loadConfig, type Config } from "../src/config.ts";
import { openDb } from "../src/db.ts";
import { Delivery } from "../src/delivery.ts";
import { FileStore } from "../src/files.ts";
import { InquiryDelivery, listInquiries } from "../src/inquiries.ts";

// Stands in for DXD's script behind "DXD dopyty". Tests must never call the live one: it writes to the sheet and sends e-mails.
let mode: "ok" | "refuse" | "html" | "lost-answer" = "ok";
const rows: any[] = [];
const script = createServer((q, s) => {
  let body = "";
  q.on("data", (d) => (body += d)).on("end", () => {
    if (mode === "refuse") return s.end(JSON.stringify({ ok: false, error: "Zaneprázdnené." }));
    if (mode === "html") return s.end("<html>Google</html>");
    rows.push(JSON.parse(body));
    if (mode === "lost-answer") return s.destroy();
    s.end(JSON.stringify({ ok: true, id: `A-${rows.length}` }));
  });
});

const dir = mkdtempSync(join(tmpdir(), "dxd-inq-"));
let cfg: Config, db: ReturnType<typeof openDb>, inquiries: InquiryDelivery, app: ReturnType<typeof createApp>;
before(async () => {
  await new Promise<void>((r) => script.listen(0, "127.0.0.1", r));
  cfg = { ...loadConfig({ PUBLIC_SITE_URL: "https://test.example", DATA_DIR: dir, BACKUP_DIR: join(dir, "b") }), inquiryScriptUrl: `http://127.0.0.1:${(script.address() as AddressInfo).port}/exec` };
  db = openDb(cfg.dataDir);
  const files = new FileStore(cfg.dataDir);
  inquiries = new InquiryDelivery(cfg, db);
  app = createApp({ cfg, db, files, delivery: new Delivery(cfg, db, files), inquiries, auth: new Auth(db) });
});
after(() => { script.close(); db.close(); rmSync(dir, { recursive: true }); });
beforeEach(() => { mode = "ok"; rows.length = 0; db.exec("DELETE FROM inquiries"); });

let ip = 0;
const post = (body: unknown, from = `10.2.0.${++ip}`) => app.request("/inquiries", { method: "POST", headers: { "x-real-ip": from }, body: JSON.stringify(body) });
const settle = async () => { while ((inquiries as unknown as { busy: boolean }).busy) await new Promise((r) => setTimeout(r, 5)); };
const only = () => listInquiries(db, true)[0];
const INQUIRY = {
  positions: [{ role: "Elektriker", count: 3, rate: "32,50" }, { role: "Monteur", count: 1, rate: "30" }], location: "München", startAsap: false, start: "2027-02-01",
  durationUnit: "months", durationValue: "6", payment: "30", company: "Muster GmbH", contact: "Erika Muster", email: "erika@example.de", phone: "+49 89 123456", notes: "", consent: true,
};

test("an enquiry reaches the script in the shape the old website used", async () => {
  assert.equal((await post(INQUIRY)).status, 200);
  await settle();
  assert.deepEqual(rows, [{ website: "", ...INQUIRY }]);
  assert.deepEqual([only().delivery.state, only().delivery.number, only().handled], ["delivered", "A-1", false]);
});

test("values that do not apply are dropped", async () => {
  await post({ ...INQUIRY, startAsap: true, durationUnit: "open", extra: "x" });
  await settle();
  assert.deepEqual([rows[0].start, rows[0].durationValue, "extra" in rows[0]], ["", "", false]);
});

test("bad input is refused in German and not stored", async () => {
  const p = INQUIRY.positions[0];
  for (const bad of [{ positions: [] }, { positions: Array(11).fill(p) }, { positions: [null] }, { positions: [{ ...p, count: 0 }] }, { positions: [{ ...p, rate: "abc" }] }, { positions: [{ ...p, rate: "501" }] },
    { location: "" }, { start: "" }, { durationValue: "105" }, { payment: "90" }, { company: "" }, { email: "x" }, { phone: "12" }, { notes: "x".repeat(2001) }, { consent: false }]) {
    const r = await post({ ...INQUIRY, ...bad });
    assert.equal(r.status, 400, JSON.stringify(bad).slice(0, 80));
    assert.match((await r.json() as any).error, /^Bitte /);
  }
  assert.equal((await post(null)).status, 400);
  assert.equal((await post({ ...INQUIRY, website: "spam" })).status, 200);
  assert.equal(listInquiries(db, true).length, 0);
});

test("one address cannot flood the form", async () => {
  let last = 0;
  for (let i = 0; i < 11; i++) last = (await post({}, "8.8.4.4")).status;
  assert.equal(last, 429);
});

test("a refusal is repeated by itself, without a second row", async () => {
  mode = "refuse";
  await post(INQUIRY); await settle();
  assert.equal(only().delivery.state, "failing"); assert.match(only().delivery.lastError!, /Zaneprázdnené/);
  mode = "ok";
  await inquiries.run();
  assert.equal(rows.length, 0, "waits before the next attempt");
  inquiries.decide(only().id, "retry");
  await inquiries.run();
  assert.deepEqual([only().delivery.state, rows.length], ["delivered", 1]);
});

test("when the row may already exist, a person decides", async () => {
  for (const m of ["lost-answer", "html"] as const) {
    mode = m; rows.length = 0; db.exec("DELETE FROM inquiries");
    await post(INQUIRY); await settle();
    assert.equal(only().delivery.state, "check", m);
    const before = rows.length;
    mode = "ok";
    assert.throws(() => inquiries.decide(only().id, "retry"));
    await inquiries.run();
    assert.equal(rows.length, before, "never repeated by itself");
    inquiries.decide(only().id, m === "html" ? "again" : "done");
    await inquiries.run();
    assert.deepEqual([only().delivery.state, rows.length], ["delivered", 1]);
  }
});

test("a server stopped in the middle of sending does not send twice; an unreachable script is tried again", async () => {
  await post(INQUIRY); await settle();
  db.exec("UPDATE inquiries SET delivered_at = NULL, sending = 1, next_at = '2020-01-01'");
  await inquiries.run();
  assert.deepEqual([only().delivery.state, rows.length], ["check", 1]);

  db.exec("UPDATE inquiries SET needs_check = 0, next_at = '2020-01-01'");
  const gone = createServer(); // a port where nothing listens any more
  await new Promise<void>((r) => gone.listen(0, "127.0.0.1", r));
  const { port } = gone.address() as AddressInfo;
  await new Promise((r) => gone.close(r));
  await new InquiryDelivery({ ...cfg, inquiryScriptUrl: `http://127.0.0.1:${port}/exec` }, db).run();
  assert.equal(only().delivery.state, "failing");
});

test("without the script DXD gets a notice with no personal data", async () => {
  const c: Config = { ...cfg, inquiryScriptUrl: undefined, mail: { brevoKey: "k", from: "web@example.sk", notify: ["dxd@example.sk"] } };
  const files = new FileStore(c.dataDir), bare = createApp({ cfg: c, db, files, delivery: new Delivery(c, db, files), inquiries: new InquiryDelivery(c, db), auth: new Auth(db) });
  const realFetch = globalThis.fetch, notices: string[] = [];
  globalThis.fetch = async (_u, init) => { notices.push(String(init?.body)); return new Response("{}"); };
  try { await bare.request("/inquiries", { method: "POST", headers: { "x-real-ip": "10.3.0.1" }, body: JSON.stringify(INQUIRY) }); } finally { globalThis.fetch = realFetch; }
  assert.equal(notices.length, 1);
  assert.match(notices[0], /admin\/dopyty/); assert.doesNotMatch(notices[0], /Muster|example\.de/);
  assert.equal((await bare.request("/admin/inquiries")).status, 401);
});

test("the two scripts cannot be mixed up", () => {
  const url = "https://script.google.com/macros/s/x/exec";
  assert.throws(() => loadConfig({ PUBLIC_SITE_URL: "https://x", APPS_SCRIPT_URL: url, INQUIRY_SCRIPT_URL: url }), /different/);
});
