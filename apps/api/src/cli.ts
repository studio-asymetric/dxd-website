import { randomBytes } from "node:crypto";
import { Auth } from "./auth.ts";
import { backup } from "./backup.ts";
import { loadConfig } from "./config.ts";
import { openDb } from "./db.ts";
import { FileStore } from "./files.ts";

const [command, email] = process.argv.slice(2);
const cfg = loadConfig(), db = openDb(cfg.dataDir);

if (command === "backup") console.log(await backup(cfg, db, new FileStore(cfg.dataDir)));
else if (command === "reset-login") {
  const auth = new Auth(db), user = auth.users().find((u) => u.email === email?.toLowerCase());
  if (!user) { console.error("Usage: npm run reset-login -- <e-mail of an existing user>"); process.exit(1); }
  const password = randomBytes(12).toString("base64url");
  await auth.resetLogin(user.id, password);
  console.log(`New password for ${user.email}: ${password}\nThe next login asks for a new 2FA setup.`);
} else { console.error("Commands: backup, reset-login <e-mail>"); process.exit(1); }
db.close();
