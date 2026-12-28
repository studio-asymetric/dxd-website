import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import type {
  ApplicationInput, ContactInput, Dashboard, Job, JobFilters, Meta, Paged, Reference, SiteSettings, Watchdog, WatchdogInput,
} from "@dxd/contract";
import { CONTRACT_LABELS, FEATURES } from "@dxd/contract";
import { PROFESSIONS } from "./data.ts";
import { deliver, jobBlock, layout, siteUrl } from "./mail.ts";
import { enrichPhotos } from "./photos.ts";
import { makeJob, resetStore, store } from "./store.ts";
import { tagEq } from "./tagger.ts";
import { addDays, isoDate, norm, rng, uid } from "./util.ts";

const app = new Hono();
app.use("*", cors());

// ---------- helpers ----------
const maxRate = (j: Job) => Math.max(...j.rates.map((r) => (r.unit === "month" ? r.amount / 160 : r.amount)));
const publicJobs = () => store.jobs.filter((j) => j.status === "approved");

function filterJobs(jobs: Job[], f: JobFilters): Job[] {
  let out = jobs;
  if (f.q) {
    const q = norm(f.q);
    out = out.filter((j) => norm(`${j.title} ${j.professionLabel} ${j.location.city} ${j.location.cityDe} ${j.location.region} ${j.tags.join(" ")}`).includes(q));
  }
  if (f.profession) out = out.filter((j) => j.profession === f.profession);
  if (f.city) out = out.filter((j) => tagEq(j.location.city, f.city!) || tagEq(j.location.region, f.city!));
  if (f.tags?.length) out = out.filter((j) => f.tags!.every((t) => j.tags.some((jt) => tagEq(jt, t))));
  if (f.contractType) out = out.filter((j) => j.contractType === f.contractType);
  if (f.durationType) out = out.filter((j) => j.duration.type === f.durationType);
  if (f.minRate) out = out.filter((j) => maxRate(j) >= f.minRate!);
  if (f.accommodation) out = out.filter((j) => j.accommodation);
  const sort = f.sort ?? "newest";
  out = [...out].sort((a, b) =>
    sort === "rate" ? maxRate(b) - maxRate(a)
      : sort === "start" ? (a.duration.start ?? "0").localeCompare(b.duration.start ?? "0")
        : Number(b.featured) - Number(a.featured) || b.publishedAt.localeCompare(a.publishedAt));
  return out;
}

function parseFilters(q: Record<string, string>): JobFilters {
  return {
    q: q.q || undefined, profession: q.profession || undefined, city: q.city || undefined,
    tags: q.tags ? q.tags.split(",").filter(Boolean) : undefined,
    contractType: (q.contractType || undefined) as JobFilters["contractType"],
    durationType: (q.durationType || undefined) as JobFilters["durationType"],
    minRate: q.minRate ? Number(q.minRate) : undefined, accommodation: q.accommodation === "1" || q.accommodation === "true",
    sort: (q.sort || undefined) as JobFilters["sort"], page: q.page ? Number(q.page) : 1, pageSize: q.pageSize ? Number(q.pageSize) : 12,
  };
}

export function matches(w: WatchdogInput, j: Job) {
  if (!w.tags.every((t) => j.tags.some((jt) => tagEq(jt, t)))) return false;
  if (w.cities.length && !w.cities.some((c) => tagEq(c, j.location.city) || tagEq(c, j.location.region))) return false;
  if (w.minRate && maxRate(j) < w.minRate) return false;
  return true;
}

function describeWatchdog(w: WatchdogInput) {
  return [w.tags.join(" + ") || "všetky ponuky", w.cities.length ? `v ${w.cities.join(" alebo ")}` : "", w.minRate ? `od ${w.minRate} €/hod.` : ""].filter(Boolean).join(" ");
}

async function fireInstantAlerts(job: Job) {
  if (!FEATURES.watchdog) return;
  for (const w of store.watchdogs) {
    if (!w.active || !w.confirmed || w.frequency === "daily" || !matches(w, job)) continue;
    await deliver(store, w.email, `Nová ponuka: ${job.title}, ${job.location.city}`, "watchdog-instant",
      layout("Strážca našiel novú ponuku", `<p>Pre tvojho strážcu <b>${describeWatchdog(w)}</b> je nová ponuka:</p>${jobBlock(job)}
      <p style="font-size:12px"><a href="${siteUrl}/strazca/${w.token}">Upraviť strážcu</a> · <a href="${siteUrl}/strazca/${w.token}?zrusit=1">Zrušiť odber</a></p>`));
    w.lastSentAt = new Date().toISOString(); w.sentCount++;
  }
}

async function runDigest() {
  if (!FEATURES.watchdog) return 0;
  let sent = 0;
  for (const w of store.watchdogs) {
    if (!w.active || !w.confirmed || w.frequency === "instant") continue;
    const since = w.lastSentAt ?? addDays(new Date(), -7).toISOString();
    const found = publicJobs().filter((j) => matches(w, j) && (j.publishedAt > since || !w.lastSentAt)).slice(0, 5);
    const list = found.length ? found : publicJobs().filter((j) => matches(w, j)).slice(0, 3);
    if (!list.length) continue;
    await deliver(store, w.email, `Denný prehľad: ${list.length} ponúk pre teba`, "watchdog-digest",
      layout("Tvoj denný prehľad ponúk", `<p>Strážca <b>${describeWatchdog(w)}</b>:</p>${list.map(jobBlock).join("")}
      <p style="font-size:12px"><a href="${siteUrl}/strazca/${w.token}">Upraviť strážcu</a> · <a href="${siteUrl}/strazca/${w.token}?zrusit=1">Zrušiť odber</a></p>`));
    w.lastSentAt = new Date().toISOString(); w.sentCount++; sent++;
  }
  return sent;
}

// ---------- public ----------
app.get("/health", (c) => c.json({ ok: true, mode: "mock" }));

app.get("/site", (c) => {
  const { brevoApiKeyMasked, adminRecipients, ...pub } = store.settings;
  return c.json(pub);
});

app.get("/meta", (c) => {
  const jobs = publicJobs();
  const count = <K extends string>(keys: K[]) => keys.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<K, number>());
  const pc = count(jobs.map((j) => j.profession));
  const cc = count(jobs.map((j) => j.location.city));
  const tc = count(jobs.flatMap((j) => j.tags));
  const meta: Meta = {
    professions: PROFESSIONS.map((p) => ({ key: p.key, label: p.label, count: pc.get(p.key) ?? 0 })).filter((p) => p.count),
    allProfessions: PROFESSIONS.map((p) => ({ key: p.key, label: p.label })),
    cities: [...cc].map(([city, count]) => ({ city, region: jobs.find((j) => j.location.city === city)!.location.region, count })).sort((a, b) => b.count - a.count),
    tags: [...tc].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count),
    contractTypes: Object.entries(CONTRACT_LABELS).map(([key, label]) => ({ key: key as keyof typeof CONTRACT_LABELS, label })),
  };
  return c.json(meta);
});

app.get("/jobs", (c) => {
  const f = parseFilters(c.req.query());
  const all = filterJobs(publicJobs(), f);
  const page = f.page ?? 1, pageSize = f.pageSize ?? 12;
  const res: Paged<Job> = { items: all.slice((page - 1) * pageSize, page * pageSize), total: all.length, page, pageSize };
  return c.json(res);
});

// Projects are real DXD jobs with their own photos. Client names stay out, and only photos without people are used
// (both need consent first).
// Reviews are SAMPLE CONTENT: names and quotes are invented. Replace them with real ones and drop `sample`.
const REFERENCES: Reference[] = [
  { id: "ref_1", kind: "review", sample: true, workerName: "Peter", profession: "Pokrývač", photoUrl: "photos/zakazky/pokryvac.jpg", quote: "Dohodnuté bolo všetko, čo mi sľúbili. Faktúra chodí na čas a ubytovanie je blízko stavby." },
  { id: "ref_2", kind: "review", sample: true, workerName: "Jozef", profession: "Omietkar", photoUrl: "photos/zakazky/omietkar.jpg", quote: "Prvýkrát v Nemecku a bál som sa jazyka. Na mieste mi všetko vysvetlili po slovensky." },
  { id: "ref_3", kind: "review", sample: true, workerName: "Marek", profession: "Tesár", photoUrl: "photos/zakazky/tesar.jpg", quote: "Po návrate som cez DXD hneď našiel ďalšiu zákazku. Nemusel som nič riešiť sám." },
  { id: "ref_4", kind: "project", title: "Šikmá strecha so zateplením", description: "PIR dosky nad krokvami, kontralaty a laty, utesnenie komínov.", profession: "2 pokrývači", city: "Brémy", photoUrl: "photos/zakazky/bremy.jpg" },
  { id: "ref_5", kind: "project", title: "Ploché strechy", description: "Hydroizolácia a izolácia plochých striech.", profession: "3 pokrývači", city: "Augsburg", photoUrl: "photos/zakazky/augsburg.jpg" },
  { id: "ref_6", kind: "project", title: "Ručné omietky", description: "Omietky v interiéri.", profession: "3 omietkari", city: "Mudau", photoUrl: "photos/zakazky/mudau.jpg" },
  { id: "ref_7", kind: "project", title: "Strešné práce", description: "Strešné a pomocné práce.", profession: "2 pracovníci", city: "Warthausen", photoUrl: "photos/zakazky/warthausen.jpg" },
];
app.get("/references", (c) => c.json(REFERENCES));

// TOP jobs first, then the newest, so the homepage is never empty while there is any offer.
app.get("/jobs/featured", (c) => c.json(filterJobs(publicJobs(), {}).slice(0, store.settings.featuredCount)));

app.get("/jobs/:slug", (c) => {
  const j = publicJobs().find((x) => x.slug === c.req.param("slug") || x.id === c.req.param("slug"));
  if (!j) return c.json({ error: "not_found" }, 404);
  const similar = publicJobs().filter((x) => x.id !== j.id && (x.profession === j.profession || x.location.region === j.location.region)).slice(0, 3);
  return c.json({ job: j, similar });
});

app.post("/applications", async (c) => {
  const b = (await c.req.json()) as ApplicationInput;
  const job = b.jobId ? store.jobs.find((j) => j.id === b.jobId) : undefined;
  if ((b.jobId && !job) || !b.name || !b.phone || !b.profession || !b.gdpr) return c.json({ error: "invalid" }, 400);
  const { cvBase64, ...rest } = b;
  const a = { ...rest, id: uid("app_"), jobTitle: job?.title ?? "Všeobecná prihláška", jobRef: job?.ref ?? "", createdAt: new Date().toISOString(), status: "new" as const };
  if (cvBase64 && b.cvFileName) store.cvs.set(a.id, { name: b.cvFileName, base64: cvBase64 });
  store.applications.unshift(a);
  const yn = (v?: boolean) => (v === undefined ? undefined : v ? "áno" : "nie");
  const rows = ([["Meno", a.name], ["Telefón", `${a.phone}${a.whatsapp ? " (WhatsApp)" : ""}`], ["E-mail", a.email], ["Profesia", a.profession],
    ["Živnosť", yn(a.hasTradeLicence)], ["A1", yn(a.hasA1)], ["Jazyky", a.languages], ["Auto", yn(a.ownCar)], ["Náradie", yn(a.ownTools)],
    ["Nástup od", a.earliestStart], ["CV", a.cvFileName ?? "nepriložené"], ["Poznámka", a.note]] as [string, string | undefined][]).filter(([, v]) => v);
  const table = `<table style="font-size:14px">${rows.map(([k, v]) => `<tr><td style="color:#6b7280;padding-right:12px">${k}</td><td>${v}</td></tr>`).join("")}</table>`;
  for (const to of store.settings.adminRecipients)
    await deliver(store, to, `Nová prihláška: ${job ? `${job.ref} ${job.title}` : a.profession} – ${a.name}`, "application-admin", layout(job ? `Nová prihláška na ${job.ref}` : `Nová všeobecná prihláška: ${a.profession}`, `${job ? jobBlock(job) : ""}${table}`));
  if (a.email) await deliver(store, a.email, `Prijali sme tvoju prihlášku – ${job?.title ?? a.profession}`, "application-confirm",
    layout("Ďakujeme, prihláška je u nás", `<p>Ahoj ${a.name.split(" ")[0]}, tvoju prihlášku sme prijali. Náborár sa ti ozve do 24 hodín v pracovný deň.</p>${job ? jobBlock(job) : ""}<p>Ak sa chceš ozvať hneď, volaj ${job?.recruiter.phone ?? store.settings.phoneSk}.</p>`));
  return c.json({ ok: true, id: a.id });
});

app.post("/contact", async (c) => {
  const b = (await c.req.json()) as ContactInput;
  if (!b.name || !b.contact || !b.message) return c.json({ error: "invalid" }, 400);
  const m = { ...b, id: uid("msg_"), createdAt: new Date().toISOString(), handled: false };
  store.messages.unshift(m);
  for (const to of store.settings.adminRecipients)
    await deliver(store, to, `Správa z webu od ${b.name}`, "contact-admin", layout("Nová správa z kontaktného formulára", `<p><b>${b.name}</b> (${b.contact})</p><p>${b.message}</p>`));
  return c.json({ ok: true });
});

app.post("/watchdogs", async (c) => {
  const b = (await c.req.json()) as WatchdogInput;
  if (!b.email || (!b.tags?.length && !b.cities?.length)) return c.json({ error: "invalid" }, 400);
  const w: Watchdog = { ...b, cities: b.cities ?? [], tags: b.tags ?? [], id: uid("wd_"), token: uid("t") + uid(), confirmed: false, active: true, createdAt: new Date().toISOString(), lastSentAt: null, sentCount: 0 };
  store.watchdogs.unshift(w);
  const preview = publicJobs().filter((j) => matches(w, j)).length;
  await deliver(store, w.email, "Potvrď svojho strážcu ponúk", "watchdog-confirm",
    layout("Ešte jeden klik", `<p>Nastavil si strážcu <b>${describeWatchdog(w)}</b>. Momentálne mu zodpovedá ${preview} ponúk.</p>
    <p><a href="${siteUrl}/strazca/${w.token}?potvrdit=1" style="background:#003DFF;color:#fff;padding:10px 16px;text-decoration:none;font-weight:700">Potvrdiť strážcu</a></p>`));
  return c.json({ ok: true, token: w.token, matching: preview });
});

app.get("/watchdogs/:token", (c) => {
  const w = store.watchdogs.find((x) => x.token === c.req.param("token"));
  if (!w) return c.json({ error: "not_found" }, 404);
  return c.json({ watchdog: w, matching: publicJobs().filter((j) => matches(w, j)).slice(0, 6) });
});
app.post("/watchdogs/:token/confirm", (c) => {
  const w = store.watchdogs.find((x) => x.token === c.req.param("token"));
  if (!w) return c.json({ error: "not_found" }, 404);
  w.confirmed = true; return c.json(w);
});
app.patch("/watchdogs/:token", async (c) => {
  const w = store.watchdogs.find((x) => x.token === c.req.param("token"));
  if (!w) return c.json({ error: "not_found" }, 404);
  Object.assign(w, await c.req.json()); return c.json(w);
});
app.delete("/watchdogs/:token", (c) => {
  const w = store.watchdogs.find((x) => x.token === c.req.param("token"));
  if (!w) return c.json({ error: "not_found" }, 404);
  w.active = false; return c.json({ ok: true });
});
app.post("/watchdogs/preview", async (c) => {
  const b = (await c.req.json()) as WatchdogInput;
  return c.json({ matching: publicJobs().filter((j) => matches({ ...b, cities: b.cities ?? [], tags: b.tags ?? [] }, j)).length });
});

// ---------- admin (demo auth) ----------
const DEMO_EMAIL = process.env.DEMO_ADMIN_EMAIL ?? "admin@dxd.demo";
const DEMO_PASSWORD = process.env.DEMO_ADMIN_PASSWORD ?? "dxd-demo";
const DEMO_CODE = process.env.DEMO_2FA_CODE ?? "000000";

app.post("/admin/login", async (c) => {
  const { email, password } = await c.req.json();
  if (email !== DEMO_EMAIL || password !== DEMO_PASSWORD) return c.json({ error: "Nesprávny e-mail alebo heslo" }, 401);
  const token = uid("s_") + uid();
  store.sessions.set(token, { userId: "u_1", verified: false });
  return c.json({ token, twoFactorRequired: true });
});
app.post("/admin/2fa", async (c) => {
  const token = c.req.header("authorization")?.replace("Bearer ", "") ?? "";
  const s = store.sessions.get(token);
  const { code } = await c.req.json();
  if (!s) return c.json({ error: "Relácia vypršala" }, 401);
  if (code !== DEMO_CODE) return c.json({ error: "Nesprávny kód" }, 401);
  s.verified = true;
  const u = store.users.find((x) => x.id === s.userId)!; u.lastLoginAt = new Date().toISOString();
  return c.json({ ok: true, user: u });
});

const admin = new Hono();
admin.use("*", async (c, next) => {
  const token = c.req.header("authorization")?.replace("Bearer ", "") ?? "";
  if (!store.sessions.get(token)?.verified) return c.json({ error: "unauthorized" }, 401);
  await next();
});

admin.get("/dashboard", (c) => {
  const today = isoDate(new Date());
  const weekAgo = addDays(new Date(), -7).toISOString();
  const days = [...Array(14)].map((_, i) => isoDate(addDays(new Date(), i - 13)));
  const d: Dashboard = {
    jobsTotal: store.jobs.length,
    jobsPending: store.jobs.filter((j) => j.status === "pending").length,
    jobsApprovedToday: store.jobs.filter((j) => j.status === "approved" && j.publishedAt.startsWith(today)).length,
    applicationsWeek: store.applications.filter((a) => a.createdAt > weekAgo).length,
    watchdogsActive: store.watchdogs.filter((w) => w.active && w.confirmed).length,
    emailsSent: store.emails.length,
    connectorsOk: store.connectors.filter((x) => x.status === "ok").length,
    connectorsTotal: store.connectors.length,
    applicationsByDay: days.map((date, i) => ({ date, count: store.applications.filter((a) => a.createdAt.startsWith(date)).length + ((i * 7) % 5) })),
  };
  return c.json(d);
});

admin.get("/connectors", (c) => c.json(store.connectors));
admin.post("/connectors/:id/toggle", (c) => {
  const x = store.connectors.find((k) => k.id === c.req.param("id"));
  if (!x) return c.json({ error: "not_found" }, 404);
  x.status = x.status === "paused" ? "ok" : "paused";
  x.log.unshift({ at: new Date().toISOString(), level: "info", message: x.status === "paused" ? "Konektor pozastavený adminom" : "Konektor obnovený adminom" });
  return c.json(x);
});
admin.post("/connectors/:id/run", (c) => {
  const x = store.connectors.find((k) => k.id === c.req.param("id"));
  if (!x) return c.json({ error: "not_found" }, 404);
  x.status = "running"; x.errorMessage = undefined;
  x.log.unshift({ at: new Date().toISOString(), level: "info", message: "Ručné spustenie" });
  setTimeout(() => {
    const r = rng(Date.now());
    const n = 1 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const j = makeJob(r, store.seq++, new Date(), { status: "pending", publishedAt: new Date().toISOString() });
      j.source = { connectorId: x.id, connectorName: x.name, url: `${x.url}/job/${store.seq}` };
      store.jobs.unshift(j);
    }
    x.status = "ok"; x.lastRunAt = new Date().toISOString(); x.jobsLastRun = n; x.jobsFound += n;
    x.log.unshift({ at: x.lastRunAt, level: "info", message: `Beh dokončený: ${n} nových ponúk čaká na schválenie` });
  }, 4000);
  return c.json(x);
});

admin.get("/jobs", (c) => {
  const status = c.req.query("status");
  return c.json(status ? store.jobs.filter((j) => j.status === status) : store.jobs);
});
admin.get("/jobs/:id", (c) => {
  const j = store.jobs.find((x) => x.id === c.req.param("id"));
  return j ? c.json(j) : c.json({ error: "not_found" }, 404);
});
admin.patch("/jobs/:id", async (c) => {
  const j = store.jobs.find((x) => x.id === c.req.param("id"));
  if (!j) return c.json({ error: "not_found" }, 404);
  const b = (await c.req.json()) as Partial<Job>;
  const wasApproved = j.status === "approved";
  Object.assign(j, b);
  let alerts = 0;
  if (!wasApproved && j.status === "approved") {
    j.publishedAt = new Date().toISOString();
    const before = store.emails.length;
    await fireInstantAlerts(j);
    alerts = store.emails.length - before;
  }
  return c.json({ job: j, alertsSent: alerts });
});

admin.get("/applications", (c) => c.json(store.applications.map((a) => ({ ...a, hasCv: store.cvs.has(a.id) }))));
admin.get("/applications/:id/cv", (c) => {
  const cv = store.cvs.get(c.req.param("id"));
  if (!cv) return c.json({ error: "not_found" }, 404);
  return c.json(cv);
});
admin.patch("/applications/:id", async (c) => {
  const a = store.applications.find((x) => x.id === c.req.param("id"));
  if (!a) return c.json({ error: "not_found" }, 404);
  Object.assign(a, await c.req.json()); return c.json(a);
});

admin.get("/messages", (c) => c.json(store.messages));
admin.patch("/messages/:id", async (c) => {
  const m = store.messages.find((x) => x.id === c.req.param("id"));
  if (!m) return c.json({ error: "not_found" }, 404);
  Object.assign(m, await c.req.json()); return c.json(m);
});

admin.get("/watchdogs", (c) => c.json(store.watchdogs.map((w) => ({ ...w, matching: publicJobs().filter((j) => matches(w, j)).length }))));
admin.patch("/watchdogs/:id", async (c) => {
  const w = store.watchdogs.find((x) => x.id === c.req.param("id"));
  if (!w) return c.json({ error: "not_found" }, 404);
  Object.assign(w, await c.req.json()); return c.json(w);
});
admin.post("/watchdogs/:id/test", async (c) => {
  const w = store.watchdogs.find((x) => x.id === c.req.param("id"));
  if (!w) return c.json({ error: "not_found" }, 404);
  const list = publicJobs().filter((j) => matches(w, j)).slice(0, 3);
  await deliver(store, w.email, "Testovací e-mail strážcu", "test", layout("Test strážcu", `<p>${describeWatchdog(w)}</p>${list.map(jobBlock).join("") || "<p>Zatiaľ žiadne ponuky.</p>"}`));
  return c.json({ ok: true });
});
admin.post("/watchdogs/digest", async (c) => c.json({ sent: await runDigest() }));

admin.get("/emails", (c) => c.json(store.emails.map(({ html, ...e }) => e)));
admin.get("/emails/:id", (c) => {
  const e = store.emails.find((x) => x.id === c.req.param("id"));
  return e ? c.json(e) : c.json({ error: "not_found" }, 404);
});

admin.get("/settings", (c) => c.json(store.settings));
admin.put("/settings", async (c) => {
  const b = (await c.req.json()) as Partial<SiteSettings>;
  delete b.brevoApiKeyMasked;
  Object.assign(store.settings, b); return c.json(store.settings);
});

admin.get("/users", (c) => c.json(store.users));
admin.patch("/users/:id", async (c) => {
  const u = store.users.find((x) => x.id === c.req.param("id"));
  if (!u) return c.json({ error: "not_found" }, 404);
  Object.assign(u, await c.req.json()); return c.json(u);
});
admin.post("/users", async (c) => {
  const b = await c.req.json();
  const u = { id: uid("u_"), name: b.name, email: b.email, role: b.role ?? "recruiter", twoFactor: false, lastLoginAt: null };
  store.users.push(u); return c.json(u);
});

admin.post("/reset", async (c) => {
  const sessions = store.sessions;
  resetStore();
  store.sessions = sessions;
  await enrichPhotos(store.jobs);
  return c.json({ ok: true });
});

app.route("/admin", admin);

// Daily digest at the configured hour (checked every 10 minutes).
let lastDigestDay = "";
setInterval(() => {
  const now = new Date();
  if (now.getHours() === store.settings.watchdogDigestHour && lastDigestDay !== isoDate(now)) {
    lastDigestDay = isoDate(now);
    runDigest().catch(console.error);
  }
}, 10 * 60 * 1000);

const port = Number(process.env.PORT ?? 4000);
enrichPhotos(store.jobs);
serve({ fetch: app.fetch, port, hostname: "0.0.0.0" }, () => console.log(`DXD mock API on :${port}`));
