# DXD website

Slovak-language jobs site for DXD s.r.o. (Slovak tradespeople, jobs in Germany) in two forms: the **demo** at asymetric.studio/dxd, with a mock API and mock admin, and the **production site** for DXD's own server, with a real API and admin.

- `apps/web` – Vite + React + TypeScript site, served under `/dxd`
- `apps/mock-api` – Hono mock server: 60+ sample jobs, auto-tagging, watchdog matching, email log (Brevo-ready), demo admin
- `apps/api` – production API: SQLite, private documents, admin with 2FA, delivery to Google, backups
- `packages/contract` – the TypeScript types all of them share

Production setup: [docs/deploy.md](docs/deploy.md).

## Run locally
```bash
npm install
npm run dev:api   # http://localhost:4000
npm run dev:web   # http://localhost:3000/dxd/
```
Admin: `/dxd/admin` – demo login prefilled (`admin@dxd.demo` / `dxd-demo`), 2FA code `000000`.

With `SAMPLE_OFFERS=1` (see Offers), to see the homepage with only a few offers, open `/dxd/?ponuky=1` (or any number) on the dev server. The published build ignores it.

## Offers
Real offers are in `apps/mock-api/src/offers.ts`, and only those are public. Run the API with `SAMPLE_OFFERS=1` to publish the generated samples too and see the site with many offers.

## Switched-off parts
`FEATURES` in `packages/contract/index.ts` turns the watchdog (menu, pages, admin, e-mails), the homepage map and the homepage search bar back on.

## References
Set in `apps/mock-api/src/references.ts`. A finished job can have `details` (shown under "Viac o zákazke") and a review can link to its `source`, e.g. Google. The projects are real; the reviews are invented samples (`sample: true`, shown with an "Ukážka" label) and must be replaced before launch.

## Applications and documents
An application for a job needs an IČO (6 to 8 digits), a CV, an A1 form and a trade licence (`JOB_DOCUMENTS` in the contract); the general form asks only for an optional CV. Each document arrives as one or more files in `ApplicationInput.documents`. Photos are shrunk in the browser first.

In the demo, uploads stay in the server's memory and disappear on restart, so do not collect real applications there. The production API stores them and passes them to DXD's Google Script once it is connected, see `docs/deploy.md`.

## Cookies and Meta pixel
Set `VITE_META_PIXEL_ID` when building (in Coolify: a build variable). Without it no pixel exists. With it, the pixel loads only after the visitor agrees in the cookie bar, and sends `PageView` and, after an application, `Lead`. Code: `apps/web/src/lib/consent.ts`.

## Privacy page
`apps/web/src/pages/Privacy.tsx` is a draft. DXD has to confirm it and fill in everything marked "[doplní DXD: …]". The terms page is still a placeholder.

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
