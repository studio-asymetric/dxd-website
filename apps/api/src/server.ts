import { serve } from "@hono/node-server";
import { deleteOld } from "./applications.ts";
import { createApp } from "./app.ts";
import { Auth } from "./auth.ts";
import { backup } from "./backup.ts";
import { loadConfig } from "./config.ts";
import { getValue, openDb } from "./db.ts";
import { Delivery } from "./delivery.ts";
import { InquiryDelivery } from "./inquiries.ts";
import { FileStore } from "./files.ts";
import { today } from "./util.ts";

const cfg = loadConfig();
const db = openDb(cfg.dataDir);
const files = new FileStore(cfg.dataDir);
const auth = new Auth(db);
const delivery = new Delivery(cfg, db, files);
const inquiries = new InquiryDelivery(cfg, db);

if (!auth.users().length) {
  if (cfg.firstAdmin) { await auth.addUser("Administrátor", cfg.firstAdmin.email, "owner", cfg.firstAdmin.password); console.log("first admin account created"); }
  else console.warn("No admin account exists. Set ADMIN_EMAIL and ADMIN_PASSWORD to create the first one.");
}
if (!delivery.on) console.warn("APPS_SCRIPT_URL is not set: applications are stored here and not sent to Google.");
if (!inquiries.on) console.warn("INQUIRY_SCRIPT_URL is not set: enquiries from companies are stored here and not sent to Google.");
if (!delivery.on && !cfg.mail) console.warn("BREVO_API_KEY, MAIL_FROM and NOTIFY_EMAILS are not set either: nobody is e-mailed about new applications.");

async function daily() {
  if (cfg.retentionDays) { const n = deleteOld(db, files, cfg.retentionDays); if (n) console.log(`retention: ${n} old applications deleted`); }
  // Runs on the first check of each day, and right after a start if today's copy is missing.
  const last = getValue<string>(db, "lastBackupAt");
  if (!last || new Date(last).toLocaleDateString("sv-SE", { timeZone: "Europe/Bratislava" }) !== today()) console.log("backup:", await backup(cfg, db, files));
}
const safely = (name: string, job: () => Promise<void>) => () => { job().catch((e) => console.error(`${name} failed:`, e)); };
const sendDue = safely("delivery", () => delivery.run()), sendInquiries = safely("enquiry delivery", () => inquiries.run()), runDaily = safely("daily jobs", daily);
sendDue(); sendInquiries(); runDaily();
const timers = [setInterval(sendDue, 30_000), setInterval(sendInquiries, 30_000), setInterval(runDaily, 10 * 60_000)];

const app = createApp({ cfg, db, files, delivery, inquiries, auth });
const server = serve({ fetch: app.fetch, port: cfg.port, hostname: "0.0.0.0" }, () => console.log(`DXD API on :${cfg.port}`));

for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, () => {
  timers.forEach(clearInterval);
  // Let running requests finish before the container stops.
  server.close(() => { db.close(); process.exit(0); });
  setTimeout(() => process.exit(0), 8000).unref();
});
