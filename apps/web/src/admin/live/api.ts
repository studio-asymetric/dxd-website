import { useCallback, useEffect, useState } from "react";
import type { AdminUser, Job, Reference } from "@dxd/contract";
import type { AdminApplication, AdminInquiry, Catalog, EditableSettings, JobInput, LoginResult, Overview, ReferenceInput, Role } from "@dxd/contract/admin";
import { request } from "../../lib/api/adapters/dxd";

const send = <T = { ok: boolean }>(method: string, path: string, json: unknown = {}) => request<T>(`/admin${path}`, { method, json });
const get = <T>(path: string) => request<T>(`/admin${path}`);

export const live = {
  login: (email: string, password: string) => send<LoginResult>("POST", "/login", { email, password }),
  verify: (code: string) => send<AdminUser>("POST", "/verify", { code }),
  logout: () => send("POST", "/logout"),
  me: () => get<AdminUser>("/me"),
  changePassword: (current: string, next: string) => send("POST", "/me/password", { current, next }),
  overview: () => get<Overview>("/overview"),
  catalog: () => get<Catalog>("/catalog"),
  jobs: () => get<Job[]>("/jobs"),
  saveJob: (j: JobInput, id?: string) => (id ? send<Job>("PUT", `/jobs/${id}`, j) : send<Job>("POST", "/jobs", j)),
  deleteJob: (id: string) => send("DELETE", `/jobs/${id}`),
  uploadPhoto: async (f: File) => (await send<{ url: string }>("POST", "/media", { base64: await toBase64(f) })).url,
  applications: () => get<AdminApplication[]>("/applications"),
  updateApplication: (id: string, p: Partial<Pick<AdminApplication, "status" | "adminNote">>) => send("PATCH", `/applications/${id}`, p),
  deliver: (id: string, how: "retry" | "again" | "done") => send("POST", `/applications/${id}/deliver`, { how }),
  deleteApplication: (id: string) => send("DELETE", `/applications/${id}`),
  documentUrl: (id: string) => `${import.meta.env.BASE_URL}api/admin/documents/${id}`,
  inquiries: () => get<AdminInquiry[]>("/inquiries"),
  handleInquiry: (id: string, handled: boolean) => send("PATCH", `/inquiries/${id}`, { handled }),
  deliverInquiry: (id: string, how: "retry" | "again" | "done") => send("POST", `/inquiries/${id}/deliver`, { how }),
  deleteInquiry: (id: string) => send("DELETE", `/inquiries/${id}`),
  references: () => get<Reference[]>("/references"),
  addReference: (r: ReferenceInput) => send<Reference>("POST", "/references", r),
  deleteReference: (id: string) => send("DELETE", `/references/${id}`),
  settings: () => get<EditableSettings>("/settings"),
  saveSettings: (s: EditableSettings) => send<EditableSettings>("PUT", "/settings", s),
  users: () => get<AdminUser[]>("/users"),
  addUser: (name: string, email: string, role: Role) => send<{ user: AdminUser; password: string }>("POST", "/users", { name, email, role }),
  resetUser: (id: string) => send<{ password: string }>("POST", `/users/${id}/reset`),
  deleteUser: (id: string) => send("DELETE", `/users/${id}`),
};

const toBase64 = (f: File) => new Promise<string>((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(",")[1] ?? "");
  r.onerror = () => rej(new Error("Súbor sa nepodarilo prečítať."));
  r.readAsDataURL(f);
});

export function toast(m: string) {
  const d = document.createElement("div");
  d.className = "toast"; d.setAttribute("role", "status"); d.textContent = m;
  document.body.append(d); setTimeout(() => d.remove(), 3500);
}
/** Runs an action and says how it went. Returns whether it worked. */
export async function act(fn: () => Promise<unknown>, done?: string): Promise<boolean> {
  try { await fn(); if (done) toast(done); return true; } catch (e) { toast((e as Error).message); return false; }
}

export function useLoad<T>(fn: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const reload = useCallback(() => fn().then((d) => { setData(d); setError(""); }).catch((e: Error & { status?: number }) => {
    if (e.status === 401) location.assign(`${import.meta.env.BASE_URL}admin/login`); else setError(e.message);
  }), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void reload(); }, [reload]);
  return { data, error, reload };
}
