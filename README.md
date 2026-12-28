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

With `SAMPLE_OFFERS=1` (see Offers), to see the homepage with only a few offers, open `/dxd/?ponuky=1` (or any number) on the dev server. The published build ignores it.

## Offers
Real offers are in `apps/mock-api/src/offers.ts`, and only those are public. Run the API with `SAMPLE_OFFERS=1` to publish the generated samples too and see the site with many offers.

## Switched-off parts
`FEATURES` in `packages/contract/index.ts` turns the watchdog (menu, pages, admin, e-mails), the homepage map and the homepage search bar back on.

## References
Set in `apps/mock-api/src/references.ts`. A finished job can have `details` (shown under "Viac o zákazke") and a review can link to its `source`, e.g. Google. The projects are real; the reviews are invented samples (`sample: true`, shown with an "Ukážka" label) and must be replaced before launch.

## Applications and documents
An application for a job needs an IČO (6 to 8 digits), a CV, an A1 form and a trade licence (`JOB_DOCUMENTS` in the contract); the general form asks only for an optional CV. Each document arrives as one or more files in `ApplicationInput.documents`. Photos are shrunk in the browser first.

DXD's Google Script (a row in a sheet and a Drive folder per applicant) is **not connected yet**: we have not seen the format it expects. It belongs in `POST /applications` in `apps/mock-api/src/server.ts`, where a comment marks the place. Until then uploads stay in the demo server's memory and disappear on restart, so do not collect real applications.

## Cookies and Meta pixel
Set `VITE_META_PIXEL_ID` when building (in Coolify: a build variable). Without it no pixel exists. With it, the pixel loads only after the visitor agrees in the cookie bar, and sends `PageView` and, after an application, `Lead`. Code: `apps/web/src/lib/consent.ts`.

## Privacy page
`apps/web/src/pages/Privacy.tsx` is a draft. DXD has to confirm it and fill in everything marked "[doplní DXD: …]". The terms page is still a placeholder.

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
