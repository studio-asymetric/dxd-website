import type { AdminApi, DxdApi } from "../types";

// Browser calls /dxd/api/*, which the dev server or nginx forwards to apps/mock-api.
const API = `${import.meta.env.BASE_URL}api`.replace(/\/{2,}/g, "/");

let adminToken = sessionStorage.getItem("dxd_admin_token") ?? "";
export const setAdminToken = (t: string) => { adminToken = t; t ? sessionStorage.setItem("dxd_admin_token", t) : sessionStorage.removeItem("dxd_admin_token"); };
export const hasAdminToken = () => !!adminToken;

async function req<T>(path: string, init?: RequestInit & { json?: unknown; token?: string }): Promise<T> {
  const headers: Record<string, string> = {};
  const tok = init?.token ?? adminToken;
  if (tok) headers.authorization = `Bearer ${tok}`;
  const r = await fetch(`${API}${path}`, {
    ...init, headers,
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
  });
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    if (r.status === 401 && path.startsWith("/admin") && !path.startsWith("/admin/login") && !path.startsWith("/admin/2fa")) {
      setAdminToken(""); location.assign(`${import.meta.env.BASE_URL}admin/login`);
    }
    throw new Error((e as { error?: string }).error ?? `HTTP ${r.status}`);
  }
  return r.json() as Promise<T>;
}
const post = <T>(p: string, json?: unknown) => req<T>(p, { method: "POST", json: json ?? {} });
const patch = <T>(p: string, json: unknown) => req<T>(p, { method: "PATCH", json });

function qs(f: Record<string, unknown>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) {
    if (v === undefined || v === "" || v === false || v === null) continue;
    p.set(k, Array.isArray(v) ? v.join(",") : String(v));
  }
  return p.toString();
}

export const mockApi: DxdApi = {
  site: () => req("/site"),
  meta: () => req("/meta"),
  listJobs: (f) => req(`/jobs?${qs({ ...f })}`),
  featuredJobs: () => req("/jobs/featured"),
  references: () => req("/references"),
  getJob: (slug) => req(`/jobs/${slug}`),
  submitApplication: (a) => post("/applications", a),
  submitInquiry: (i) => post("/inquiries", i),
  sendContact: (c) => post("/contact", c),
  createWatchdog: (w) => post("/watchdogs", w),
  previewWatchdog: (w) => post("/watchdogs/preview", w),
  getWatchdog: (t) => req(`/watchdogs/${t}`),
  confirmWatchdog: (t) => post(`/watchdogs/${t}/confirm`),
  updateWatchdog: (t, p) => patch(`/watchdogs/${t}`, p),
  cancelWatchdog: (t) => req(`/watchdogs/${t}`, { method: "DELETE" }),
};

export const mockAdminApi: AdminApi = {
  login: (email, password) => post("/admin/login", { email, password }),
  verify2fa: (token, code) => req("/admin/2fa", { method: "POST", json: { code }, token }),
  dashboard: () => req("/admin/dashboard"),
  connectors: () => req("/admin/connectors"),
  toggleConnector: (id) => post(`/admin/connectors/${id}/toggle`),
  runConnector: (id) => post(`/admin/connectors/${id}/run`),
  jobs: (status) => req(`/admin/jobs${status ? `?status=${status}` : ""}`),
  updateJob: (id, p) => patch(`/admin/jobs/${id}`, p),
  applications: () => req("/admin/applications"),
  updateApplication: (id, p) => patch(`/admin/applications/${id}`, p),
  messages: () => req("/admin/messages"),
  updateMessage: (id, p) => patch(`/admin/messages/${id}`, p),
  watchdogs: () => req("/admin/watchdogs"),
  updateWatchdog: (id, p) => patch(`/admin/watchdogs/${id}`, p),
  testWatchdog: (id) => post(`/admin/watchdogs/${id}/test`),
  runDigest: () => post("/admin/watchdogs/digest"),
  emails: () => req("/admin/emails"),
  email: (id) => req(`/admin/emails/${id}`),
  settings: () => req("/admin/settings"),
  saveSettings: (s) => req("/admin/settings", { method: "PUT", json: s }),
  users: () => req("/admin/users"),
  updateUser: (id, p) => patch(`/admin/users/${id}`, p),
  resetDemo: () => post("/admin/reset"),
};
