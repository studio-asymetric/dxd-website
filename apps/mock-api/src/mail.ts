import type { Email, Job } from "@dxd/contract";
import { uid } from "./util.ts";

/**
 * Mail adapter. Default "log": every email is stored and visible in Admin > Email log.
 * Set EMAIL_PROVIDER=brevo and BREVO_API_KEY to send real mail through Brevo's transactional API.
 */
const SITE_URL = process.env.PUBLIC_SITE_URL ?? "https://asymmetric.studio/dxd";

export function layout(title: string, body: string) {
  return `<div style="font-family:Arial,sans-serif;background:#f3f5fa;padding:24px">
  <div style="max-width:560px;margin:auto;background:#fff">
    <div style="background:#050D1F;padding:20px 24px;color:#fff;font-weight:700;letter-spacing:2px">DXD <span style="font-weight:400;opacity:.7;letter-spacing:0">industrial workforce</span></div>
    <div style="height:6px;background:#003DFF"></div>
    <div style="padding:24px;color:#050D1F;line-height:1.5">
      <h1 style="font-size:20px;margin:0 0 16px">${title}</h1>${body}
    </div>
    <div style="padding:16px 24px;font-size:12px;color:#6b7280;border-top:1px solid #e5e7eb">DXD s.r.o., Mostová 27, 034 01 Ružomberok · +421 948 884 804 · info@dxdgroup.eu</div>
  </div></div>`;
}

export function jobBlock(j: Job) {
  const rate = j.rates.map((r) => `${r.role}: ${r.amount} €/hod.`).join(", ");
  return `<div style="border:1px solid #e5e7eb;padding:12px 16px;margin:0 0 12px">
    <div style="font-size:12px;color:#003DFF;font-weight:700">${j.location.city}, ${j.location.region}</div>
    <div style="font-weight:700;font-size:16px">${j.title}</div>
    <div style="font-size:14px">${rate}</div>
    <a href="${SITE_URL}/prace/${j.slug}" style="color:#003DFF;font-weight:700;font-size:14px">Zobraziť ponuku →</a></div>`;
}

export const siteUrl = SITE_URL;

export async function deliver(
  store: { emails: Email[]; settings: { emailProvider: "log" | "brevo" } },
  to: string, subject: string, kind: Email["kind"], html: string,
) {
  const provider = store.settings.emailProvider === "brevo" && process.env.BREVO_API_KEY ? "brevo" : "log";
  const email: Email = { id: uid("em_"), to, subject, kind, html, createdAt: new Date().toISOString(), provider };
  store.emails.unshift(email);
  if (provider === "brevo") {
    fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": process.env.BREVO_API_KEY!, "content-type": "application/json" },
      body: JSON.stringify({
        sender: { name: "DXD", email: process.env.MAIL_FROM ?? "info@dxdgroup.eu" },
        to: [{ email: to }], subject, htmlContent: html,
      }),
    }).catch((e) => console.error("brevo send failed", e));
  }
  return email;
}
