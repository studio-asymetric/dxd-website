# Putting the site on DXD's own server

Two containers from `docker-compose.prod.yml`: `web` (the site, nginx) and `dxd-api` (applications, job offers, admin). Data is in two Docker volumes and survives deploys: `dxd-data` (database and documents) and `dxd-backups`.

The demo at asymetric.studio/dxd uses `docker-compose.yml` and is separate.

## 1. Before the first deploy
- Server with Coolify, ports 80 and 443 open.
- DNS record of the site's address pointing to the server.
- The Google script, see [integrations/google-apps-script](../integrations/google-apps-script/README.md). It can also be connected later: applications wait on the server and are sent once it is.

## 2. Coolify
1. New resource from this repository, build pack **Docker Compose**, compose file `/docker-compose.prod.yml`.
2. Give the domain to the service `web`, port 80. `dxd-api` gets no domain.
3. Fill in the settings below and deploy.

| Setting | Needed | Meaning |
|---|---|---|
| `PUBLIC_SITE_URL` | yes | Address of the site, e.g. `https://praca.example.sk` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | first start | Creates the first owner account (password of 12+ characters). Delete both after the first login |
| `APPS_SCRIPT_URL`, `APPS_SCRIPT_SECRET` | for Google | Where applications are sent |
| `SITE_INDEXABLE` | at launch | `true` lets search engines in. Then redeploy, it is set at build time |
| `VITE_META_PIXEL_ID` | for adverts | Meta pixel, loaded only after consent. Set at build time |
| `BREVO_API_KEY`, `MAIL_FROM`, `NOTIFY_EMAILS` | no | Short notice of a new application, without personal data, and a warning when sending to Google keeps failing |
| `RETENTION_DAYS` | DXD decides | Deletes applications older than this. Empty keeps them |
| `BACKUP_KEEP_DAYS` | no | Default 14 |

The API refuses to start with half-filled settings and says which one is missing in its log.

## 3. After the first deploy
1. Open `/admin`, sign in and scan the QR code with an authenticator app.
2. Add the other users, DXD as owner.
3. Add the real job offer. "Ponuka platí do" takes it off the site by itself.
4. Send a test application with all documents from a phone. Check it in the admin, in the sheet and in Drive, then delete it in all three.

## Everyday operation
- **Health:** `https://<site>/api/health` answers `{"ok":true}`. Use it for uptime alerts.
- **Warnings:** the admin's first page shows failed deliveries, a missing backup and low disk space. Under 500 MB free, the site stops taking applications.
- **Lost phone or password:** an owner uses "Nové heslo a kód". If the only owner is locked out, run in the `dxd-api` container: `npm run reset-login -- their@email`.
- **Deleting an applicant:** the admin deletes the data on the server, and the backups follow after `BACKUP_KEEP_DAYS`. The Drive folder and the sheet row must be deleted by hand.

## Backups
Every day the API copies the database and documents to `dxd-backups`. That covers a mistake or a broken update, but it is on the same disk. **Turn on Hetzner's server backups** for the case that the server itself is lost.

Extra copy at any time, in the `dxd-api` container: `npm run backup`.

Restore, with `dxd-api` stopped, in a container that has both volumes:

```sh
rm -rf /data/*
cp /backups/dxd-YYYY-MM-DD.sqlite /data/dxd.sqlite
cp -r /backups/documents /backups/media /data/
chown -R node:node /data
```

This replaces all current data, so first copy `/data` elsewhere if anything in it is still needed.

## Trying it locally
```sh
PUBLIC_SITE_URL=http://localhost:3000 ADMIN_EMAIL=me@example.sk ADMIN_PASSWORD=some-long-password COOKIE_SECURE=false npm run dev -w @dxd/api
VITE_API_MODE=dxd VITE_BASE_PATH=/ npm run dev:web
```
