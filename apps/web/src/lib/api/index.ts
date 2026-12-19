import { dxdApi } from "./adapters/dxd";
import { mockAdminApi, mockApi } from "./adapters/mock";

/** The one place the backend is chosen. Pages import `api` and `adminApi`, never fetch directly. */
export const api = import.meta.env.VITE_API_MODE === "dxd" ? dxdApi : mockApi;
/** Admin screens exist only against the mock; DXD's real admin replaces them. */
export const adminApi = mockAdminApi;
export * from "./types";
export { setAdminToken, hasAdminToken } from "./adapters/mock";
