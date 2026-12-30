import type { DxdApi } from "../types";

/**
 * Adapter for the production API in apps/api. Switched on with VITE_API_MODE=dxd.
 * The watchdog (FEATURES.watchdog) exists only in the demo so far.
 */
const API = `${import.meta.env.BASE_URL}api`;
const later = (name: string) => () => Promise.reject(new Error(`${name} is not part of the production API yet`));

export async function request<T>(path: string, init: { method?: string; json?: unknown } = {}): Promise<T> {
  const r = await fetch(`${API}${path}`, {
    method: init.method,
    // The admin API acts only on requests with this header, which another website cannot send.
    headers: { ...(init.json !== undefined && { "content-type": "application/json" }), ...(path.startsWith("/admin") && { "x-dxd-admin": "1" }) },
    body: init.json === undefined ? undefined : JSON.stringify(init.json),
  });
  if (!r.ok) {
    const e = (await r.json().catch(() => ({}))) as { error?: string };
    throw Object.assign(new Error(e.error ?? `HTTP ${r.status}`), { status: r.status });
  }
  return r.json() as Promise<T>;
}

function query(f: object) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v) p.set(k, Array.isArray(v) ? v.join(",") : String(v));
  return p.toString();
}

export const dxdApi: DxdApi = {
  site: () => request("/site"),
  meta: () => request("/meta"),
  listJobs: (f) => request(`/jobs?${query(f)}`),
  featuredJobs: () => request("/jobs/featured"),
  references: () => request("/references"),
  getJob: (slug) => request(`/jobs/${encodeURIComponent(slug)}`),
  submitApplication: (a) => request("/applications", { method: "POST", json: a }),
  submitInquiry: (i) => request("/inquiries", { method: "POST", json: i }),
  sendContact: later("sendContact"),
  createWatchdog: later("createWatchdog"), previewWatchdog: later("previewWatchdog"), getWatchdog: later("getWatchdog"),
  confirmWatchdog: later("confirmWatchdog"), updateWatchdog: later("updateWatchdog"), cancelWatchdog: later("cancelWatchdog"),
};
