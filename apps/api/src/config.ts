import { resolve } from "node:path";

/** Every setting comes from the environment, so no secret ever sits in the repository. See docs/deploy.md for the list. */
export interface Config {
  port: number;
  dataDir: string;
  backupDir: string;
  backupKeepDays: number;
  siteUrl: string;
  cookieSecure: boolean;
  firstAdmin?: { email: string; password: string };
  /** Address of DXD's Google script, ending in /exec. */
  appsScriptUrl?: string;
  /** Address of DXD's other Google script, the one for enquiries from German companies. */
  inquiryScriptUrl?: string;
  mail?: { brevoKey: string; from: string; notify: string[] };
  /** Applications older than this many days are deleted. Unset keeps them until someone deletes them. */
  retentionDays?: number;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const problems: string[] = [];
  const get = (k: string) => env[k]?.trim() || undefined;
  const number = (k: string) => {
    const v = get(k);
    if (v === undefined) return undefined;
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1) problems.push(`${k} must be a whole number above 0`);
    return n;
  };
  /** Settings that only work together: all of them or none. */
  const group = (...keys: string[]) => {
    const values = keys.map(get);
    if (values.every((v) => v === undefined)) return undefined;
    keys.forEach((k, i) => { if (values[i] === undefined) problems.push(`${k} is missing (needed together with ${keys.filter((x) => x !== k).join(", ")})`); });
    return values as string[];
  };

  const siteUrl = get("PUBLIC_SITE_URL")?.replace(/\/$/, "");
  if (!siteUrl) problems.push("PUBLIC_SITE_URL is missing, e.g. https://praca.example.sk");
  const admin = group("ADMIN_EMAIL", "ADMIN_PASSWORD");
  if (admin?.[1] && admin[1].length < 12) problems.push("ADMIN_PASSWORD needs at least 12 characters");
  const scriptUrl = (k: string) => {
    const v = get(k);
    if (v && !/^https:\/\/script\.google\.com\/.+\/exec$/.test(v)) problems.push(`${k} must look like https://script.google.com/macros/s/.../exec`);
    return v;
  };
  const script = scriptUrl("APPS_SCRIPT_URL"), inquiryScript = scriptUrl("INQUIRY_SCRIPT_URL");
  if (script && script === inquiryScript) problems.push("INQUIRY_SCRIPT_URL and APPS_SCRIPT_URL are two different scripts");
  const mail = group("BREVO_API_KEY", "MAIL_FROM", "NOTIFY_EMAILS");

  const cfg: Config = {
    port: number("PORT") ?? 4000,
    dataDir: resolve(get("DATA_DIR") ?? "./data"),
    backupDir: resolve(get("BACKUP_DIR") ?? "./backups"),
    backupKeepDays: number("BACKUP_KEEP_DAYS") ?? 14,
    siteUrl: siteUrl ?? "",
    cookieSecure: get("COOKIE_SECURE") !== "false",
    firstAdmin: admin && { email: admin[0], password: admin[1] },
    appsScriptUrl: script,
    inquiryScriptUrl: inquiryScript,
    mail: mail && { brevoKey: mail[0], from: mail[1], notify: (mail[2] ?? "").split(",").map((x) => x.trim()).filter(Boolean) },
    retentionDays: number("RETENTION_DAYS"),
  };
  if (problems.length) throw new Error(`Settings are not complete:\n- ${problems.join("\n- ")}`);
  return cfg;
}
