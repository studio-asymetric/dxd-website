import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The site lives under /dxd (asymmetric.studio/dxd). The API is reached at /dxd/api,
// proxied in dev to the mock server and in production by the nginx container.
const base = process.env.VITE_BASE_PATH ?? "/dxd/";
export default defineConfig({
  base,
  plugins: [react()],
  server: {
    port: 3000, host: true,
    proxy: { [`${base}api`]: { target: process.env.API_BASE_URL ?? "http://localhost:4000", rewrite: (p) => p.replace(new RegExp(`^${base}api`), "") } },
  },
  preview: { port: 3000, host: true },
});
