import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import Database from "better-sqlite3";
import { deleteOld } from "../src/applications.ts";
import { createApp } from "../src/app.ts";
import { Auth, currentStep, totp } from "../src/auth.ts";
import { backup } from "../src/backup.ts";
import { loadConfig, type Config } from "../src/config.ts";
import { openDb } from "../src/db.ts";
import { Delivery } from "../src/delivery.ts";
import { InquiryDelivery } from "../src/inquiries.ts";
import { cleanName, detectType, FileStore } from "../src/files.ts";
import { FakeScript } from "./fake-script.ts";

const dir = mkdtempSync(join(tmpdir(), "dxd-api-"));
const PASSWORD = "correct horse battery";
const PDF = Buffer.from("%PDF-1.4 test").toString("base64");
const PHOTO = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(50)]).toString("base64");

const script = new FakeScript();
let cfg: Config, db: ReturnType<typeof openDb>, files: FileStore, delivery: Delivery, auth: Auth, app: ReturnType<typeof createApp>;
let cookie = "";

before(async () => {
  await script.listen();
  cfg = {
    ...loadConfig({ PUBLIC_SITE_URL: "https://test.example", DATA_DIR: join(dir, "data"), BACKUP_DIR: join(dir, "backups") }),
    appsScriptUrl: script.url,
  };
  db = openDb(cfg.dataDir); files = new FileStore(cfg.dataDir); auth = new Auth(db); delivery = new Delivery(cfg, db, files);
  await auth.addUser("Owner", "Owner@Example.sk", "owner", PASSWORD);
  app = createApp({ cfg, db, files, delivery, inquiries: new InquiryDelivery(cfg, db), auth });
});
after(() => { script.close(); db.close(); rmSync(dir, { recursive: true }); });

let ipCount = 0;
const call = (path: string, method = "GET", body?: unknown, headers: Record<string, string> = {}) => app.request(path, {
  method, body: body === undefined ? undefined : JSON.stringify(body),
  headers: { "content-type": "application/json", "x-dxd-admin": "1", "x-real-ip": `10.0.0.${++ipCount}`, cookie, ...headers },
});
const setCookieOf = (r: Response) => r.headers.get("set-cookie")!.split(";")[0];
const settle = async () => { for (let i = 0; i < 100 && ((delivery as unknown as { busy: boolean }).busy || db.prepare("SELECT 1 FROM deliveries WHERE attempts = 0").get()); i++) await new Promise((r) => setTimeout(r, 20)); };

const JOB = {
  title: "Zemné práce", professionLabel: "Pomocný pracovník", description: "Výkopové práce.", photoUrl: "photos/building.jpg",
  location: { city: "Mníchov", cityDe: "München", region: "Bavorsko", country: "DE", lat: 48.1, lng: 11.5 },
  rates: [{ role: "Pracovník", amount: 25, unit: "hour", currency: "EUR" }], contractType: "zivnost",
  duration: { type: "fixed", start: "2027-01-04", end: "2027-03-01" }, hoursPerWeek: 50, hoursPlus: true, positions: 2,
  requirements: ["Prax v odbore", "Aktívna živnosť", "Formulár A1"], offers: ["Ubytovanie"], languages: [], accommodation: true, featured: false,
  recruiter: { name: "Dominik", phone: "+421 900 000 000", whatsapp: true }, status: "approved",
};
const person = { name: "Ján Skúška", phone: "+421 900 111 222", profession: "Murár", gdpr: true };
const docs = [{ kind: "cv", fileName: "cv.pdf", base64: PDF }, { kind: "a1", fileName: "a1-1.jpg", base64: PHOTO }, { kind: "a1", fileName: "a1-2.jpg", base64: PHOTO }, { kind: "tradeLicence", fileName: "../../etc/živnosť.exe", base64: PDF }];

test("admin is closed without a full login", async () => {
  for (const p of ["/admin/applications", "/admin/overview", "/admin/documents/x", "/admin/users", "/admin/jobs"]) assert.equal((await call(p)).status, 401, p);
  assert.equal((await call("/admin/login", "POST", { email: "owner@example.sk", password: "wrong" })).status, 401);
  assert.equal((await call("/admin/login", "POST", { email: "nobody@example.sk", password: PASSWORD })).status, 401);
});

test("login needs password and code, and a code works once", async () => {
  const r = await call("/admin/login", "POST", { email: "owner@example.sk", password: PASSWORD });
  const { step, setup } = await r.json() as any;
  assert.equal(step, "setup"); assert.match(setup.qrSvg, /<svg/);
  assert.match(r.headers.get("set-cookie")!, /HttpOnly.*Secure.*SameSite=Strict/i);
  cookie = setCookieOf(r);
  assert.equal((await call("/admin/applications")).status, 401, "password alone is not enough");
  assert.equal((await call("/admin/verify", "POST", { code: "abcdef" })).status, 401);
  const code = totp(setup.secret, currentStep());
  const ok = await call("/admin/verify", "POST", { code });
  assert.equal(ok.status, 200);
  const before = cookie; cookie = setCookieOf(ok);
  assert.notEqual(before, cookie);
  assert.equal((await call("/admin/me")).status, 200);

  const again = await call("/admin/login", "POST", { email: "owner@example.sk", password: PASSWORD }, { cookie: "" });
  const second = await again.json() as any;
  assert.deepEqual(second, { step: "code" }, "the secret is shown only once");
  assert.equal((await call("/admin/verify", "POST", { code }, { cookie: setCookieOf(again) })).status, 401, "used code");
});

test("totp matches the RFC 6238 example", () => assert.equal(totp("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", Math.floor(1111111109 / 30)), "081804"));

test("guessing a code ends the attempt; guessing a password is slowed down", async () => {
  const r = await call("/admin/login", "POST", { email: "owner@example.sk", password: PASSWORD }, { cookie: "" });
  for (let i = 0; i < 6; i++) await call("/admin/verify", "POST", { code: "xxxxxx" }, { cookie: setCookieOf(r) });
  assert.match((await (await call("/admin/verify", "POST", { code: "xxxxxx" }, { cookie: setCookieOf(r) })).json() as any).error, /vypršalo/);
  const last = [];
  for (let i = 0; i < 11; i++) last.push((await call("/admin/login", "POST", { email: "a@b.sk", password: "nope" }, { "x-real-ip": "9.9.9.9", cookie: "" })).status);
  assert.equal(last.at(-1), 429);
});

test("another website cannot act through an open session", async () =>
  assert.equal((await call("/admin/jobs", "POST", JOB, { "x-dxd-admin": "" })).status, 403));

let job: any;
test("a new server starts with DXD's first offer, which the admin can edit", async () => {
  const [offer] = await (await call("/admin/jobs")).json() as any[];
  assert.deepEqual([offer.slug, offer.status === "approved" || offer.status === "expired"], ["montaz-zemnicov-barleben", true]);
  const { photo, id, ref, slug, profession, summary, tags, source, publishedAt, ...input } = offer;
  const saved = await call(`/admin/jobs/${id}`, "PUT", { ...input, photoUrl: photo.url, status: "pending" });
  assert.equal(saved.status, 200);
  assert.deepEqual([(await saved.json() as any).slug, (await (await call("/jobs")).json() as any).total], [slug, 0]);
});

test("a job is public only while approved and valid, and keeps its address", async () => {
  job = await (await call("/admin/jobs", "POST", { ...JOB, status: "pending" })).json();
  assert.equal((await (await call("/jobs")).json() as any).total, 0);
  job = await (await call(`/admin/jobs/${job.id}`, "PUT", { ...JOB, title: "Zemné a výkopové práce" })).json();
  assert.equal(job.slug, "zemne-prace-munchen-1002");
  assert.equal((await (await call("/jobs?q=vykop")).json() as any).total, 1);
  assert.equal((await call(`/jobs/${job.slug}`)).status, 200);
  await call(`/admin/jobs/${job.id}`, "PUT", { ...JOB, validUntil: "2020-01-01" });
  assert.equal((await call(`/jobs/${job.slug}`)).status, 404);
  assert.equal((await call("/applications", "POST", { ...person, jobId: job.id, ico: "12 345 678", documents: docs })).status, 409);
  await call(`/admin/jobs/${job.id}`, "PUT", { ...JOB, validUntil: "2099-01-01" });
  assert.equal((await call(`/jobs/${job.slug}`)).status, 200);
  for (const bad of [{ rates: [] }, { photoUrl: "https://evil.example/x.jpg" }, { duration: { type: "fixed", start: "2027-03-01", end: "2027-01-01" } }, { title: "" }])
    assert.equal((await call("/admin/jobs", "POST", { ...JOB, ...bad })).status, 400, JSON.stringify(bad));
});

test("a job application needs all three documents; the general one does not", async () => {
  const missing = await call("/applications", "POST", { ...person, jobId: job.id, ico: "12345678", documents: docs.slice(0, 1) });
  assert.equal(missing.status, 400);
  assert.equal((await missing.json() as any).error, "Prilož ešte: Formulár A1, Živnostenský list.");
  for (const ico of [undefined, "123", "abcdefgh"]) assert.match((await (await call("/applications", "POST", { ...person, jobId: job.id, ico, documents: docs })).json() as any).error, /IČO/);
  assert.match((await (await call("/applications", "POST", { ...person, documents: Array(6).fill(docs[0]) })).json() as any).error, /najviac 5/);
  assert.equal((await call("/applications", "POST", { ...person, gdpr: false })).status, 400);
  assert.equal((await call("/applications", "POST", { ...person, documents: [{ kind: "cv", fileName: "cv.pdf", base64: Buffer.from("<script>").toString("base64") }] })).status, 400);
  assert.equal(readdirSync(files.documents).length, 0, "a refused application leaves no files");
  assert.equal((await call("/applications", "POST", { ...person, jobId: job.id, ico: "12 345 678", documents: docs })).status, 200);
  assert.equal((await call("/applications", "POST", person)).status, 200);
  await settle();
  assert.equal(script.rows.length, 2); assert.equal(script.mails, 2);
  const [a, g] = script.rows;
  assert.deepEqual([a.form, a.status, a.data.ico, a.data.trade, a.data.project], ["job", "Nový", "12345678", "Murár", "DXD-1002 Zemné práce"]);
  assert.deepEqual(a.files.map((f) => f.type), ["zivotopis", "a1", "a1", "zivnost"]);
  assert.equal(a.files[0].b64, PDF);
  assert.deepEqual([g.form, g.status, g.files.length], ["general", "Nový", 0]);
  assert.equal((await (await call("/admin/applications")).json() as any[]).find((x) => x.ico).delivery.number, "DXD-P-2026-0001");
});

test("the honeypot answers normally and stores nothing", async () => {
  assert.equal((await call("/applications", "POST", { ...person, website: "http://spam" })).status, 200);
  assert.equal((db.prepare("SELECT COUNT(*) n FROM applications").get() as any).n, 2);
});

test("too large files are refused with a clear sentence", async () => {
  const big = (mb: number) => Buffer.concat([Buffer.from("%PDF-"), Buffer.alloc(mb * 1024 * 1024)]).toString("base64");
  const one = await call("/applications", "POST", { ...person, documents: [{ kind: "cv", fileName: "x.pdf", base64: big(10) }] });
  assert.equal(one.status, 413); assert.match((await one.json() as any).error, /10 MB/);
  const sum = await call("/applications", "POST", { ...person, documents: [0, 1, 2].map(() => ({ kind: "a1", fileName: "x.pdf", base64: big(7) })) });
  assert.equal(sum.status, 413); assert.match((await sum.json() as any).error, /20 MB/);
  const body = await call("/applications", "POST", { ...person, note: "x".repeat(31 * 1024 * 1024) });
  assert.equal(body.status, 413);
});

test("one address cannot flood the form", async () => {
  let last = 0;
  for (let i = 0; i < 21; i++) last = (await call("/applications", "POST", {}, { "x-real-ip": "8.8.8.8" })).status;
  assert.equal(last, 429);
});

const find = async (name: string) => (await (await call("/admin/applications")).json() as any[]).find((a) => a.name === name);
const rowsOf = (name: string) => script.rows.filter((r) => r.data.name === name);
let phone = 910_000_000;
const apply = async (name: string) => { await call("/applications", "POST", { ...person, name, phone: `+421${phone++}`, jobId: job.id, ico: "12345678", documents: docs }); await settle(); return find(name); };
const decide = async (id: string, how: string) => { const r = await call(`/admin/applications/${id}/deliver`, "POST", { how }); await settle(); return r.status; };

test("a delivery that fails at any step continues without a second row, file or e-mail", async () => {
  for (const [action, fault] of [["get", "html"], ["get", "other-script"], ["start", "refuse"], ["upload", "refuse"], ["upload", "html"], ["finish", "refuse"], ["finish", "lost-answer"]] as const) {
    const name = `Peter ${action} ${fault}`, mails = script.mails;
    script.faults = { [action]: fault };
    const a = await apply(name);
    assert.equal(a.delivery.state, "failing", name);
    assert.ok(a.delivery.lastError);
    await delivery.run();
    assert.equal((await find(name)).delivery.state, "failing", "waits before the next attempt");
    await decide(a.id, "retry");
    assert.equal((await find(name)).delivery.state, "delivered", name);
    const rows = rowsOf(name);
    assert.deepEqual([rows.length, rows[0].status, rows[0].files.length, script.mails - mails], [1, "Nový", 4, 1], name);
  }
});

test("when the script may already have the row, a person decides", async () => {
  script.faults = { start: "lost-answer" };
  let a = await apply("Ján Nejasný");
  assert.equal(a.delivery.state, "check");
  await decide(a.id, "retry");
  assert.equal(rowsOf("Ján Nejasný").length, 1, "never repeated by itself");
  assert.equal(await decide(a.id, "again"), 200);
  a = await find("Ján Nejasný");
  assert.equal(a.delivery.state, "delivered"); assert.equal(rowsOf("Ján Nejasný").length, 2);
  assert.equal(await decide(a.id, "again"), 409, "a delivered one cannot be sent twice");

  script.faults = { upload: "refuse" };
  a = await apply("Ján Vypršaný");
  script.sessions.clear();
  await decide(a.id, "retry");
  a = await find("Ján Vypršaný");
  assert.equal(a.delivery.state, "check"); assert.match(a.delivery.lastError, /DXD-P-2026-/);
  assert.equal(rowsOf("Ján Vypršaný").length, 1);
  await decide(a.id, "done");
  assert.equal((await find("Ján Vypršaný")).delivery.state, "delivered");
});

test("a restart in the middle of start is noticed too", async () => {
  script.faults = { get: "html" };
  const a = await apply("Ján Reštart");
  db.prepare("UPDATE deliveries SET start_sent = 1 WHERE application_id = ?").run(a.id);
  await decide(a.id, "retry");
  assert.equal((await find("Ján Reštart")).delivery.state, "check");
  assert.equal(rowsOf("Ján Reštart").length, 0);
});

test("without the script: DXD gets a notice, the admin works, and everything goes out once it is connected", async () => {
  const bare: Config = { ...cfg, appsScriptUrl: undefined }, mailed: Config = { ...bare, mail: { brevoKey: "k", from: "web@example.sk", notify: ["dxd@example.sk"] } };
  const appOf = (c: Config) => createApp({ cfg: c, db, files, delivery: new Delivery(c, db, files), inquiries: new InquiryDelivery(c, db), auth });
  const get = async (c: Config, path: string) => (await appOf(c).request(path, { headers: { cookie, "x-dxd-admin": "1" } })).json() as any;
  assert.equal((await get(bare, "/admin/overview")).noticesOn, false);
  assert.equal((await get(mailed, "/admin/overview")).noticesOn, true);

  const realFetch = globalThis.fetch, notices: string[] = [], name = "Ján Skorý";
  globalThis.fetch = async (_url, init) => { notices.push(String(init?.body)); return new Response("{}"); };
  try {
    const r = await appOf(mailed).request("/applications", { method: "POST", headers: { "content-type": "application/json", "x-real-ip": "10.1.0.1" },
      body: JSON.stringify({ ...person, name, phone: "+421 911 222 333", jobId: job.id, ico: "12345678", documents: docs }) });
    assert.equal(r.status, 200);
  } finally { globalThis.fetch = realFetch; }
  assert.equal(notices.length, 1);
  assert.match(notices[0], /dxd@example\.sk/); assert.doesNotMatch(notices[0], /Skorý|911/);
  const a = (await get(mailed, "/admin/applications")).find((x: any) => x.name === name);
  assert.deepEqual([a.delivery.state, a.documents.length, rowsOf(name).length], ["off", 4, 0]);
  assert.equal((await appOf(mailed).request(`/admin/documents/${a.documents[0].id}`, { headers: { cookie } })).status, 200);

  await delivery.run();
  assert.deepEqual([(await find(name)).delivery.state, rowsOf(name).length, rowsOf(name)[0].files.length], ["delivered", 1, 4]);
});

test("documents download only for an admin; deleting removes them; backup restores", async () => {
  const list = await (await call("/admin/applications")).json() as any[], a = list.find((x) => x.documents.length === 4), d = a.documents[0];
  assert.equal((await call(`/admin/documents/${d.id}`, "GET", undefined, { cookie: "" })).status, 401);
  assert.equal((await call(`/media/${d.id}`)).status, 404);
  const file = await call(`/admin/documents/${d.id}`);
  assert.match(file.headers.get("content-disposition")!, /^attachment/);
  assert.equal(Buffer.from(await file.arrayBuffer()).toString("base64"), PDF);

  const copy = new Database(await backup(cfg, db, files), { readonly: true });
  assert.equal((copy.prepare("SELECT COUNT(*) n FROM applications").get() as any).n, list.length); copy.close();
  assert.ok(existsSync(join(cfg.backupDir, "documents", d.id)));

  assert.equal((await call(`/admin/applications/${a.id}`, "DELETE")).status, 200);
  assert.equal((await call(`/admin/documents/${d.id}`)).status, 404);
  assert.ok(!existsSync(join(files.documents, d.id)));
  db.prepare("UPDATE deleted_documents SET deleted_at = '2020-01-01'").run();
  await backup(cfg, db, files);
  assert.ok(!existsSync(join(cfg.backupDir, "documents", d.id)), "the backup copy goes after the retention period");

  db.prepare("UPDATE applications SET created_at = '2020-01-01T00:00:00.000Z' WHERE name = 'Ján Vypršaný'").run();
  assert.equal(deleteOld(db, files, 365), 1);
});

test("a recruiter cannot manage users or settings", async () => {
  const { password, user } = await (await call("/admin/users", "POST", { name: "Nábor", email: "nabor@example.sk", role: "recruiter" })).json() as any;
  const login = await call("/admin/login", "POST", { email: "nabor@example.sk", password }, { cookie: "" });
  const code = totp((await login.json() as any).setup.secret, currentStep());
  const c = setCookieOf(await call("/admin/verify", "POST", { code }, { cookie: setCookieOf(login) }));
  assert.equal((await call("/admin/applications", "GET", undefined, { cookie: c })).status, 200);
  assert.equal((await call("/admin/users", "GET", undefined, { cookie: c })).status, 403);
  assert.equal((await call("/admin/settings", "PUT", {}, { cookie: c })).status, 403);
  assert.equal((await call(`/admin/users/${user.id}/reset`, "POST", {})).status, 200);
  assert.equal((await call("/admin/me", "GET", undefined, { cookie: c })).status, 401, "a reset ends open sessions");
  const owner = (await (await call("/admin/users")).json() as any[]).find((u) => u.role === "owner");
  assert.equal((await call(`/admin/users/${owner.id}`, "DELETE")).status, 400);
});

test("settings: missing or half-filled ones stop the start", () => {
  assert.throws(() => loadConfig({}), /PUBLIC_SITE_URL/);
  assert.throws(() => loadConfig({ PUBLIC_SITE_URL: "https://x", APPS_SCRIPT_URL: "https://script.google.com/macros/s/x/dev" }), /exec/);
  assert.throws(() => loadConfig({ PUBLIC_SITE_URL: "https://x", ADMIN_EMAIL: "a@b.sk", ADMIN_PASSWORD: "short" }), /12/);
});

test("file names and types", () => {
  assert.equal(cleanName("C:\\fakepath\\Môj životopis.pdf", "pdf"), "Môj životopis.pdf");
  assert.equal(cleanName("..", "jpg"), "dokument.jpg");
  assert.equal(detectType(Buffer.from("MZ executable")), null);
});
