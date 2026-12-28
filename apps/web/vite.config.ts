import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The site lives under /dxd (asymetric.studio/dxd). The API is reached at /dxd/api,
// proxied in dev to the local API and otherwise by the nginx container. The production site uses VITE_BASE_PATH=/.
const base = process.env.VITE_BASE_PATH ?? "/dxd/";
/** Search engines are kept out until launch: SITE_INDEXABLE=true at build time removes the noindex tag. */
const indexable = { name: "indexable", transformIndexHtml: (html: string) => (process.env.SITE_INDEXABLE === "true" ? html.replace(/^\s*<meta name="robots".*\n/m, "") : html) };
export default defineConfig({
  base,
  plugins: [react(), indexable],
  server: {
    port: 3000, host: true,
    proxy: { [`${base}api`]: { target: process.env.API_BASE_URL ?? "http://localhost:4000", rewrite: (p) => p.replace(new RegExp(`^${base}api`), "") } },
  },
  preview: { port: 3000, host: true },
});
