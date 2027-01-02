import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import type { AdminUser, Reference } from "@dxd/contract";
import type { EditableSettings, Overview, Role } from "@dxd/contract/admin.ts";
import { deleteApplication, listApplications, saveApplication, type DocRow } from "./applications.ts";
import { Auth, SESSION_HOURS } from "./auth.ts";
import { CATALOG } from "./catalog.ts";
import { number, object, oneOf, text } from "./check.ts";
import type { Config } from "./config.ts";
import { getSettings, getValue, setValue, type Db } from "./db.ts";
import type { Delivery } from "./delivery.ts";
import { inquiryLimitMessage, INQUIRY_LINK, listInquiries, saveInquiry, type InquiryDelivery } from "./inquiries.ts";
import { decode, detectType, type FileStore } from "./files.ts";
import { allJobs, filterJobs, findJob, meta, page, parseFilters, publicJobs, readJobInput, saveJob } from "./jobs.ts";
import { Limiter } from "./limit.ts";
import { notify } from "./mail.ts";
import { daysAgo, uid, UserError } from "./util.ts";

const COOKIE = "dxd_admin";
const MINUTE = 60_000;
type Env = { Variables: { user: AdminUser } };

export function createApp({ cfg, db, files, delivery, inquiries, auth }: { cfg: Config; db: Db; files: FileStore; delivery: Delivery; inquiries: InquiryDelivery; auth: Auth }) {
  const app = new Hono<Env>();
  // Set by our nginx from the address Traefik saw; the API itself is not reachable from outside.
  const ip = (c: Context) => c.req.header("x-real-ip") ?? "local";
  const json = async (c: Context) => c.req.json().catch(() => { throw new UserError("Údaje sa nepodarilo prečítať."); });
  // Mobile operators put many people behind one address, so this stops a script, not a busy evening.
  const applyLimit = new Limiter(20, 60 * MINUTE);
  const inquiryLimit = new Limiter(10, 60 * MINUTE);
  const loginLimit = new Limiter(10, 15 * MINUTE);

  app.onError((e, c) => {
    if (e instanceof UserError) return c.json({ error: e.message }, e.status);
    console.error(`${c.req.method} ${c.req.path}:`, e);
    return c.json({ error: "Niečo sa pokazilo. Skús to znova alebo nám zavolaj." }, 500);
  });
  app.notFound((c) => c.json({ error: "not_found" }, 404));
  app.use("*", async (c, next) => { await next(); if (!c.res.headers.has("cache-control")) c.res.headers.set("cache-control", "no-store"); });

  // ---------- website ----------
  app.get("/health", (c) => { db.prepare("SELECT 1 FROM jobs LIMIT 1").get(); return c.json({ ok: true }); });
  app.get("/site", (c) => c.json({ ...getSettings(db), photoSource: "local", emailProvider: cfg.mail ? "brevo" : "log", watchdogDigestHour: 7 }));
  app.get("/meta", (c) => c.json(meta(publicJobs(db))));
  app.get("/jobs", (c) => c.json(page(publicJobs(db), parseFilters(c.req.query()))));
  app.get("/jobs/featured", (c) => c.json(filterJobs(publicJobs(db), {}).slice(0, getSettings(db).featuredCount)));
  app.get("/jobs/:slug", (c) => {
    const jobs = publicJobs(db), job = jobs.find((j) => j.slug === c.req.param("slug"));
    if (!job) return c.json({ error: "not_found" }, 404);
    return c.json({ job, similar: jobs.filter((j) => j.id !== job.id && (j.profession === job.profession || j.location.region === job.location.region)).slice(0, 3) });
  });
  const references = () => (db.prepare("SELECT data FROM refs ORDER BY position, rowid").all() as { data: string }[]).map((r) => JSON.parse(r.data) as Reference);
  app.get("/references", (c) => c.json(references()));
  app.get("/media/:name", (c) => {
    const name = c.req.param("name"), type = /^[\w-]+\.(jpg|png|webp)$/.exec(name)?.[1];
    if (!type) return c.json({ error: "not_found" }, 404);
    try {
      return c.body(new Uint8Array(readFileSync(join(files.media, name))), 200, { "content-type": type === "jpg" ? "image/jpeg" : `image/${type}`, "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" });
    } catch { return c.json({ error: "not_found" }, 404); }
  });

  app.post("/applications",
    async (c, next) => { applyLimit.take(ip(c), "Z tohto pripojenia prišlo priveľa prihlášok. Skús to o hodinu alebo nám zavolaj."); await next(); },
    bodyLimit({ maxSize: 30 * 1024 * 1024, onError: () => { throw new UserError("Všetky súbory spolu môžu mať najviac 20 MB.", 413); } }),
    async (c) => {
      const body = await json(c);
      // A field people never see. A script that fills it gets a normal answer and nothing is stored.
      if ((body as { website?: unknown } | null)?.website) return c.json({ ok: true, id: uid("app_") });
      const saved = saveApplication(db, files, body);
      void delivery.run();
      // The script writes its own e-mail about each application.
      if (!delivery.on) void notify(cfg, `Nová prihláška ${saved.jobRef}`.trim(), saved.jobRef ? `Na ponuku ${saved.jobRef} prišla nová prihláška.` : "Prišla nová všeobecná prihláška.");
      return c.json({ ok: true, id: saved.id });
    });

  // Errors here are in German: the page is for companies in Germany.
  app.post("/inquiries",
    async (c, next) => { inquiryLimit.take(ip(c), inquiryLimitMessage); await next(); },
    bodyLimit({ maxSize: 100 * 1024, onError: () => { throw new UserError("Die Anfrage ist zu lang.", 413); } }),
    async (c) => {
      const body = await c.req.json().catch(() => null);
      if ((body as { website?: unknown } | null)?.website) return c.json({ ok: true });
      saveInquiry(db, body);
      void inquiries.run();
      // DXD's script writes its own e-mail about each enquiry.
      if (!inquiries.on) void notify(cfg, "Nový dopyt od firmy", "Cez web prišiel nový dopyt od nemeckej firmy.", INQUIRY_LINK);
      return c.json({ ok: true });
    });

  // ---------- admin ----------
  const admin = new Hono<Env>();
  admin.use("*", bodyLimit({ maxSize: 15 * 1024 * 1024 }));
  admin.use("*", async (c, next) => {
    // Another website cannot add this header, so it cannot act through an admin's open session.
    if (c.req.method !== "GET" && c.req.header("x-dxd-admin") !== "1") throw new UserError("Neplatná požiadavka.", 403);
    await next();
  });
  const putCookie = (c: Context, token: string, seconds: number) => setCookie(c, COOKIE, token, { httpOnly: true, secure: cfg.cookieSecure, sameSite: "Strict", path: "/", maxAge: seconds });

  admin.post("/login", async (c) => {
    const b = object(await json(c)), email = text(b.email, "E-mail", 200);
    loginLimit.take(ip(c), "Príliš veľa pokusov. Skús to o 15 minút.");
    const { token, result } = await auth.login(email, text(b.password, "Heslo", 200));
    putCookie(c, token, 600);
    return c.json(result);
  });
  admin.post("/verify", async (c) => {
    const { token, user } = auth.verify(getCookie(c, COOKIE) ?? "", text(object(await json(c)).code, "Kód", 10));
    loginLimit.clear(ip(c));
    putCookie(c, token, SESSION_HOURS * 3600);
    return c.json(user);
  });
  admin.post("/logout", (c) => { auth.logout(getCookie(c, COOKIE) ?? ""); deleteCookie(c, COOKIE, { path: "/", secure: cfg.cookieSecure }); return c.json({ ok: true }); });

  admin.use("*", async (c, next) => {
    const user = auth.user(getCookie(c, COOKIE));
    if (!user) throw new UserError("Prihlás sa.", 401);
    c.set("user", user);
    await next();
  });
  const only = (...roles: Role[]) => async (c: Context<Env>, next: () => Promise<void>) => {
    if (!roles.includes(c.get("user").role)) throw new UserError("Na toto nemáš oprávnenie.", 403);
    await next();
  };

  admin.get("/me", (c) => c.json(c.get("user")));
  admin.post("/me/password", async (c) => {
    const b = object(await json(c));
    loginLimit.take(`pw:${c.get("user").id}`, "Príliš veľa pokusov. Skús to o 15 minút.");
    await auth.changePassword(c.get("user").id, text(b.current, "Súčasné heslo", 200), text(b.next, "Nové heslo", 200), getCookie(c, COOKIE)!);
    return c.json({ ok: true });
  });

  admin.get("/overview", (c) => {
    const apps = listApplications(db, delivery.on), firms = listInquiries(db, inquiries.on);
    const o: Overview = {
      jobsPublished: publicJobs(db).length, applicationsNew: apps.filter((a) => a.status === "new").length,
      applicationsWeek: apps.filter((a) => a.createdAt > daysAgo(7)).length, deliveryOn: delivery.on, noticesOn: delivery.on || !!cfg.mail,
      deliveriesWaiting: apps.filter((a) => a.delivery.state === "waiting").length, deliveriesToCheck: apps.filter((a) => a.delivery.state === "check").length, deliveriesFailing: apps.filter((a) => a.delivery.state === "failing").length,
      inquiriesNew: firms.filter((i) => !i.handled).length, inquiryDeliveryOn: inquiries.on, inquiryNoticesOn: inquiries.on || !!cfg.mail,
      inquiriesStuck: firms.filter((i) => i.delivery.state === "failing" || i.delivery.state === "check").length,
      lastBackupAt: getValue<string>(db, "lastBackupAt"), freeDiskMb: files.freeMb(),
    };
    return c.json(o);
  });
  admin.get("/catalog", (c) => c.json(CATALOG));

  admin.get("/jobs", (c) => c.json(allJobs(db)));
  admin.post("/jobs", async (c) => c.json(saveJob(db, readJobInput(await json(c)))));
  admin.put("/jobs/:id", async (c) => c.json(saveJob(db, readJobInput(await json(c)), c.req.param("id"))));
  admin.delete("/jobs/:id", (c) => {
    if (!findJob(db, c.req.param("id"))) throw new UserError("Ponuka sa nenašla.", 404);
    db.prepare("DELETE FROM jobs WHERE id = ?").run(c.req.param("id"));
    return c.json({ ok: true });
  });

  admin.post("/media", async (c) => {
    const data = decode(object(await json(c)).base64, "Fotka"), type = detectType(data);
    if (!type?.image) throw new UserError("Fotka: použi JPG, PNG alebo WebP.");
    const name = `${randomBytes(12).toString("hex")}.${type.ext}`;
    files.write(files.media, name, data);
    return c.json({ url: `api/media/${name}` });
  });

  admin.get("/applications", (c) => c.json(listApplications(db, delivery.on)));
  admin.patch("/applications/:id", async (c) => {
    const b = object(await json(c)), id = c.req.param("id");
    const old = db.prepare("SELECT status, admin_note FROM applications WHERE id = ?").get(id) as { status: string; admin_note: string } | undefined;
    if (!old) throw new UserError("Prihláška sa nenašla.", 404);
    db.prepare("UPDATE applications SET status = ?, admin_note = ? WHERE id = ?").run(
      b.status === undefined ? old.status : oneOf(b.status, "Stav", ["new", "contacted", "placed", "rejected"] as const),
      b.adminNote === undefined ? old.admin_note : text(b.adminNote, "Poznámka", 2000, false), id);
    return c.json({ ok: true });
  });
  admin.post("/applications/:id/deliver", async (c) => {
    const id = c.req.param("id");
    // What to do with one that may already be in the sheet: send it as new, or accept that it is there.
    const how = oneOf(object(await json(c)).how, "Odoslanie", ["retry", "again", "done"] as const);
    if (how === "retry") delivery.retryNow(id); else delivery.resolve(id, how);
    void delivery.run();
    return c.json({ ok: true });
  });
  admin.delete("/applications/:id", (c) => { deleteApplication(db, files, c.req.param("id")); return c.json({ ok: true }); });
  admin.get("/documents/:id", (c) => {
    const d = db.prepare("SELECT * FROM documents WHERE id = ?").get(c.req.param("id")) as DocRow | undefined;
    if (!d) throw new UserError("Dokument sa nenašiel.", 404);
    // Always a download, never shown inside the site: the content comes from strangers.
    return c.body(new Uint8Array(files.readDocument(d.id)), 200, {
      "content-type": d.mime, "x-content-type-options": "nosniff",
      "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(d.file_name).replace(/['()*]/g, (x) => `%${x.charCodeAt(0).toString(16)}`)}`,
    });
  });

  admin.get("/inquiries", (c) => c.json(listInquiries(db, inquiries.on)));
  admin.patch("/inquiries/:id", async (c) => {
    if (!db.prepare("UPDATE inquiries SET handled = ? WHERE id = ?").run(object(await json(c)).handled === true ? 1 : 0, c.req.param("id")).changes) throw new UserError("Dopyt sa nenašiel.", 404);
    return c.json({ ok: true });
  });
  admin.post("/inquiries/:id/deliver", async (c) => {
    inquiries.decide(c.req.param("id"), oneOf(object(await json(c)).how, "Odoslanie", ["retry", "again", "done"] as const));
    void inquiries.run();
    return c.json({ ok: true });
  });
  admin.delete("/inquiries/:id", (c) => {
    if (!db.prepare("DELETE FROM inquiries WHERE id = ?").run(c.req.param("id")).changes) throw new UserError("Dopyt sa nenašiel.", 404);
    return c.json({ ok: true });
  });

  admin.get("/references", (c) => c.json(references()));
  admin.post("/references", async (c) => {
    const b = object(await json(c));
    const photo = text(b.photoUrl, "Fotka", 300, false);
    if (photo && (!/^(photos|api\/media)\/[\w./-]+$/.test(photo) || photo.includes(".."))) throw new UserError("Fotka: vyber jednu z ponuky alebo nahraj vlastnú.");
    const base = { id: uid("ref_"), profession: text(b.profession, "Profesia", 80), ...(photo ? { photoUrl: photo } : {}) };
    const r: Reference = oneOf(b.kind, "Typ", ["review", "project"] as const) === "review"
      ? { ...base, kind: "review", quote: text(b.quote, "Text hodnotenia", 600), workerName: text(b.workerName, "Meno", 80) }
      : { ...base, kind: "project", title: text(b.title, "Názov", 120), description: text(b.description, "Popis", 600), city: text(b.city, "Mesto", 60) };
    db.prepare("INSERT INTO refs VALUES (?, (SELECT COALESCE(MIN(position), 0) - 1 FROM refs), ?)").run(r.id, JSON.stringify(r));
    return c.json(r);
  });
  admin.delete("/references/:id", (c) => { db.prepare("DELETE FROM refs WHERE id = ?").run(c.req.param("id")); return c.json({ ok: true }); });

  admin.get("/settings", (c) => c.json(getSettings(db)));
  admin.put("/settings", only("owner", "admin"), async (c) => {
    const b = object(await json(c));
    const s: EditableSettings = {
      companyName: text(b.companyName, "Názov firmy", 100), phoneSk: text(b.phoneSk, "Telefón SK", 30), phoneDe: text(b.phoneDe, "Telefón DE", 30),
      email: text(b.email, "E-mail", 200), address: text(b.address, "Adresa", 200), heroTitle: text(b.heroTitle, "Titulok", 120),
      heroSubtitle: text(b.heroSubtitle, "Podtitulok", 300, false), featuredCount: number(b.featuredCount, "Počet ponúk na úvodnej stránke", 1, 30),
    };
    setValue(db, "site", s);
    return c.json(s);
  });

  const userId = (c: Context<Env>) => c.req.param("id") ?? "";
  admin.get("/users", only("owner"), (c) => c.json(auth.users()));
  admin.post("/users", only("owner"), async (c) => {
    const b = object(await json(c)), password = randomBytes(12).toString("base64url");
    const email = text(b.email, "E-mail", 200);
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new UserError("Skontroluj e-mail.");
    const user = await auth.addUser(text(b.name, "Meno", 80), email, oneOf(b.role, "Rola", ["owner", "admin", "recruiter"] as const), password);
    return c.json({ user, password });
  });
  admin.post("/users/:id/reset", only("owner"), async (c) => {
    const password = randomBytes(12).toString("base64url");
    await auth.resetLogin(userId(c), password);
    return c.json({ password });
  });
  admin.delete("/users/:id", only("owner"), (c) => { auth.removeUser(userId(c)); return c.json({ ok: true }); });

  app.route("/admin", admin);
  return app;
}
