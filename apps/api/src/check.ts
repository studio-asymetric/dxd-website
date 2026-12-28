import { UserError } from "./util.ts";

/** Small readers for untrusted JSON. Each returns a clean value or throws a sentence the person can act on. */
export type Raw = Record<string, unknown>;

export function object(v: unknown, label = "Údaje"): Raw {
  if (typeof v !== "object" || v === null || Array.isArray(v)) throw new UserError(`${label}: nesprávny formát.`);
  return v as Raw;
}
export function text(v: unknown, label: string, max: number, required = true): string {
  const s = typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim() : "";
  if (required && !s) throw new UserError(`Vyplň pole: ${label}.`);
  if (s.length > max) throw new UserError(`${label}: najviac ${max} znakov.`);
  return s;
}
export function number(v: unknown, label: string, min: number, max: number): number {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max) throw new UserError(`${label}: zadaj číslo od ${min} do ${max}.`);
  return v;
}
export function oneOf<T extends string>(v: unknown, label: string, allowed: readonly T[]): T {
  if (!allowed.includes(v as T)) throw new UserError(`${label}: vyber jednu z možností.`);
  return v as T;
}
export function list<T>(v: unknown, label: string, max: number, read: (item: unknown) => T): T[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v) || v.length > max) throw new UserError(`${label}: najviac ${max} položiek.`);
  return v.map(read);
}
export function date(v: unknown, label: string): string | null {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) throw new UserError(`${label}: nesprávny dátum.`);
  return v;
}
