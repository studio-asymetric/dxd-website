import type { Duration, Job, Rate } from "@dxd/contract";

export const asset = (p: string) => `${import.meta.env.BASE_URL}${p.replace(/^\//, "")}`;
export const photoUrl = (u: string) => (u.startsWith("http") ? u : u.startsWith(import.meta.env.BASE_URL) ? u : asset(u));
// Non-breaking spaces keep a date such as "11. 3." on one line.
export const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("sk-SK", { day: "numeric", month: "numeric", year: "numeric" }).replace(/\s/g, "\u00a0") : "");
export const fmtShort = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("sk-SK", { day: "numeric", month: "numeric" }).replace(/\s/g, "\u00a0") : "");
export const unitLabel = (r: Rate) => (r.unit === "hour" ? "€/hod." : r.unit === "day" ? "€/deň" : "€/mesiac");
export const rateText = (r: Rate) => `${r.amount.toLocaleString("sk-SK")} ${unitLabel(r)}`;
export const topRate = (j: Job) => [...j.rates].sort((a, b) => b.amount - a.amount)[0];
export const hoursText = (j: Job) => `${j.hoursPerWeek}${j.hoursPlus ? "+" : ""} h/týždeň`;
export const daysBetween = (a: string, b: string) => Math.round((+new Date(b) - +new Date(a)) / 86400000);
const count = (n: number, one: string, few: string, many: string) => `${n} ${n === 1 ? one : n > 1 && n < 5 ? few : many}`;
export const weeksText = (n: number) => count(n, "týždeň", "týždne", "týždňov");
export const monthsText = (n: number) => count(n, "mesiac", "mesiace", "mesiacov");
export const jobsText = (n: number) => count(n, "ponuka", "ponuky", "ponúk");
export const startText = (d: Duration) => (d.start ? fmtDate(d.start) : "priebežne");
/** How long the job runs, in words: "9 týždňov, do 11. 3.", "dlhodobo", "sezónne, 4 mesiace". */
export const lengthText = (d: Duration) =>
  d.type === "fixed" && d.start && d.end ? `${weeksText(Math.max(1, Math.ceil(daysBetween(d.start, d.end) / 7)))}, do\u00a0${fmtShort(d.end)}`
    : d.type === "seasonal" ? `sezónne${d.seasonMonths?.length ? `, ${monthsText(d.seasonMonths.length)}` : ""}` : "dlhodobo";
/** The same for the detail page, as a large length and the dates under it. */
export const lengthParts = (d: Duration): { length: string; dates: string } =>
  d.type === "fixed" && d.start && d.end ? { length: weeksText(Math.max(1, Math.ceil(daysBetween(d.start, d.end) / 7))), dates: `${fmtDate(d.start)} – ${fmtDate(d.end)}` }
    : { length: lengthText(d), dates: d.start ? `od ${fmtDate(d.start)}` : "" };
export const fmtDateTime = (iso: string) => new Date(iso).toLocaleString("sk-SK", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
export const telHref = (p: string) => `tel:${p.replace(/\s/g, "")}`;
export const waHref = (p: string, text?: string) => `https://wa.me/${p.replace(/[^\d]/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
export const useTitle = (t: string) => { document.title = `${t} | DXD`; };
/** The address from the settings, which are in Slovak, for the German pages. */
export const addressDe = (a = "Mostová 27, 034 01 Ružomberok") => `${a.replace(/,\s*(Slovensko|Slovakia)\s*$/i, "")}, Slowakei`;
