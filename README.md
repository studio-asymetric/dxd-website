# DXD website

Slovak-language jobs site for DXD s.r.o. (Slovak tradespeople, jobs in Germany) in two forms: the **demo** at asymetric.studio/dxd, with a mock API and mock admin, and the **production site** for DXD's own server, with a real API and admin.

- `apps/web` – Vite + React + TypeScript site, served under `/dxd`
- `apps/mock-api` – Hono mock server: 60+ sample jobs, auto-tagging, watchdog matching, email log (Brevo-ready), demo admin
- `apps/api` – production API: SQLite, private documents, admin with 2FA, delivery to Google, backups
- `integrations/google-apps-script` – script that puts applications into DXD's sheet and Drive
- `packages/contract` – the TypeScript types all of them share

Production setup: [docs/deploy.md](docs/deploy.md).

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

## Demo or production
`VITE_API_MODE` decides at build time: `mock` (default) uses `apps/mock-api` and the demo admin, `dxd` uses `apps/api` and the production admin in `apps/web/src/admin/live`. Tests of the production API: `npm test -w @dxd/api`.

## Demo e-mail (Brevo)
Default: emails are only logged (Admin > E-maily). Set `EMAIL_PROVIDER=brevo`, `BREVO_API_KEY`, `MAIL_FROM` on the mock-api service to send real mail.

## Demo photos
Default: curated DXD photos. Set `PHOTO_SOURCE=pexels` + `PEXELS_API_KEY` or `unsplash` + `UNSPLASH_ACCESS_KEY` for stock photos with credit.

## Demo deploy (Coolify, ops.asymetric.studio)
Docker Compose build pack from this repo. `web` is exposed at `asymetric.studio/dxd` through the Traefik labels in `docker-compose.yml` (priority 100 so it wins over the main site); `/dxd/api` is proxied to `mock-api` inside the compose network. Data resets on each deploy.

## Fonts
`apps/web/public/fonts` holds CHANEY Wide (atipofoundry.com, check the licence before public use beyond the demo) and Atkinson Hyperlegible (OFL).
