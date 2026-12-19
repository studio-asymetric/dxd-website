import type { Job, Rate } from "@dxd/contract";

export const asset = (p: string) => `${import.meta.env.BASE_URL}${p.replace(/^\//, "")}`;
export const photoUrl = (u: string) => (u.startsWith("http") ? u : u.startsWith(import.meta.env.BASE_URL) ? u : asset(u));
export const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("sk-SK", { day: "numeric", month: "numeric", year: "numeric" }) : "");
export const fmtShort = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("sk-SK", { day: "numeric", month: "numeric" }) : "");
export const unitLabel = (r: Rate) => (r.unit === "hour" ? "€/hod." : r.unit === "day" ? "€/deň" : "€/mesiac");
export const rateText = (r: Rate) => `${r.amount.toLocaleString("sk-SK")} ${unitLabel(r)}`;
export const topRate = (j: Job) => [...j.rates].sort((a, b) => b.amount - a.amount)[0];
export const hoursText = (j: Job) => `${j.hoursPerWeek}${j.hoursPlus ? "+" : ""} h/týždeň`;
export const daysBetween = (a: string, b: string) => Math.round((+new Date(b) - +new Date(a)) / 86400000);
export const fmtDateTime = (iso: string) => new Date(iso).toLocaleString("sk-SK", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
export const telHref = (p: string) => `tel:${p.replace(/\s/g, "")}`;
export const waHref = (p: string, text?: string) => `https://wa.me/${p.replace(/[^\d]/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
export const useTitle = (t: string) => { document.title = `${t} | DXD`; };
