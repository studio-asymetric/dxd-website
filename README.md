# DXD website frontend (v1 demo)

Slovak-language jobs site for DXD s.r.o. (Slovak tradespeople, jobs in Germany) plus a **mock API** and a **mock admin**, so the whole flow can be shown before DXD's real backend exists.

- `apps/web` – Vite + React + TypeScript site, served under `/dxd`
- `apps/mock-api` – Hono mock server: 60+ sample jobs, auto-tagging, watchdog matching, email log (Brevo-ready), demo admin
- `packages/contract` – the TypeScript types both sides share (the API contract we hand to DXD's backend team)

## Run locally
```bash
npm install
npm run dev:api   # http://localhost:4000
npm run dev:web   # http://localhost:3000/dxd/
```
Admin: `/dxd/admin` – demo login prefilled (`admin@dxd.demo` / `dxd-demo`), 2FA code `000000`.

To see the homepage with only a few offers, open `/dxd/?ponuky=1` (or any number) on the dev server. The published build ignores it.

## Switched-off parts
`FEATURES` in `packages/contract/index.ts` turns the watchdog (menu, pages, admin, e-mails), the homepage map and the homepage search bar back on.

## References
Set in `apps/mock-api/src/server.ts`. The projects are real; the reviews are invented samples (`sample: true`, shown with an "Ukážka" label) and must be replaced before launch.

## Swapping the mock for the real API
The site only calls `api` / `adminApi` from `apps/web/src/lib/api/index.ts`.
1. Implement the methods in `apps/web/src/lib/api/adapters/dxd.ts`, mapping DXD's fields onto `packages/contract`.
2. Build with `VITE_API_MODE=dxd`.
3. Delete `apps/mock-api` and the `/admin` routes (DXD's own admin replaces them).

## Email (Brevo)
Default: emails are only logged (Admin > E-maily). Set `EMAIL_PROVIDER=brevo`, `BREVO_API_KEY`, `MAIL_FROM` on the mock-api service to send real mail.

## Photos
Default: curated DXD photos. Set `PHOTO_SOURCE=pexels` + `PEXELS_API_KEY` or `unsplash` + `UNSPLASH_ACCESS_KEY` for stock photos with credit.

## Deploy (Coolify, ops.asymetric.studio)
Docker Compose build pack from this repo. `web` is exposed at `asymetric.studio/dxd` through the Traefik labels in `docker-compose.yml` (priority 100 so it wins over the main site); `/dxd/api` is proxied to `mock-api` inside the compose network. Data resets on each deploy.

## Fonts
`apps/web/public/fonts` holds CHANEY Wide (atipofoundry.com, check the licence before public use beyond the demo) and Atkinson Hyperlegible (OFL).
