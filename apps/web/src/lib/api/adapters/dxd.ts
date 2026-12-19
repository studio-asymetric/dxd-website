import type { DxdApi } from "../types";

/**
 * Adapter for DXD's real API. Implement each method by calling their endpoints and mapping
 * their field names onto the types in packages/contract. Anything not implemented throws,
 * so it is obvious what is still missing.
 *
 * Switch on with VITE_API_MODE=dxd and VITE_DXD_API_URL=https://...
 */
const nope = (name: string) => () => { throw new Error(`DXD API adapter: ${name} not implemented yet`); };

export const dxdApi: DxdApi = {
  site: nope("site"), meta: nope("meta"), listJobs: nope("listJobs"), featuredJobs: nope("featuredJobs"), references: nope("references"),
  getJob: nope("getJob"), submitApplication: nope("submitApplication"), sendContact: nope("sendContact"),
  createWatchdog: nope("createWatchdog"), previewWatchdog: nope("previewWatchdog"), getWatchdog: nope("getWatchdog"),
  confirmWatchdog: nope("confirmWatchdog"), updateWatchdog: nope("updateWatchdog"), cancelWatchdog: nope("cancelWatchdog"),
};
