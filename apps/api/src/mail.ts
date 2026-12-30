import type { Config } from "./config.ts";
import { escapeHtml } from "./util.ts";

/**
 * Short notices to DXD through Brevo. They never carry an applicant's name, phone or documents:
 * DXD asked not to collect applications in mailboxes, and mail is no place for a trade licence.
 */
export async function notify(cfg: Config, subject: string, text: string, link = { path: "prihlasky", label: "Otvoriť prihlášky" }): Promise<void> {
  if (!cfg.mail) return;
  try {
    const r = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST", signal: AbortSignal.timeout(20_000),
      headers: { "api-key": cfg.mail.brevoKey, "content-type": "application/json" },
      body: JSON.stringify({
        sender: { name: "DXD web", email: cfg.mail.from }, to: cfg.mail.notify.map((email) => ({ email })), subject,
        htmlContent: `<p>${escapeHtml(text)}</p><p><a href="${cfg.siteUrl}/admin/${link.path}">${link.label}</a></p>`,
      }),
    });
    if (!r.ok) console.error(`mail: Brevo answered ${r.status}`);
  } catch (e) { console.error("mail: not sent,", (e as Error).message); }
}
