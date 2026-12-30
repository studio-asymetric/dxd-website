# Putting the site on DXD's own server

Two containers from `docker-compose.prod.yml`: `web` (the site, nginx) and `dxd-api` (applications, job offers, admin). Data is in two Docker volumes and survives deploys: `dxd-data` (database and documents) and `dxd-backups`.

The demo at asymetric.studio/dxd uses `docker-compose.yml` and is separate.

## 1. Before the first deploy
- Server with Coolify, ports 80 and 443 open.
- An address of the site that points to the server. A temporary one is fine, see [Temporary address](#temporary-address).
- The address of DXD's script "DXD web – prihlášky" (in that project: Deploy > Manage deployments > Web app, ending in `/exec`). Not the registration script, see [The Google script](#the-google-script). It can also be connected later, see [Connecting it later](#connecting-it-later).

## 2. Coolify
1. New resource from this repository, build pack **Docker Compose**, compose file `/docker-compose.prod.yml`.
2. Give the domain to the service `web`, port 80. `dxd-api` gets no domain.
3. Fill in the settings below and deploy.

| Setting | Needed | Meaning |
|---|---|---|
| `PUBLIC_SITE_URL` | yes | Address of the site, e.g. `https://praca.example.sk` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | first start | Creates the first owner account (password of 12+ characters). Delete both after the first login |
| `APPS_SCRIPT_URL` | for Google | DXD's script "DXD web – prihlášky". Treat it as a secret: whoever knows it can send applications |
| `INQUIRY_SCRIPT_URL` | for Google | DXD's other script, for enquiries from German companies. See [Enquiries from companies](#enquiries-from-companies) |
| `SITE_INDEXABLE` | at launch | `true` lets search engines in. Then redeploy, it is set at build time |
| `VITE_META_PIXEL_ID` | for adverts | Meta pixel, loaded only after consent. Set at build time |
| `BREVO_API_KEY`, `MAIL_FROM`, `NOTIFY_EMAILS` | yes, without the script | E-mails DXD about each new application until the script is connected, with no personal data. After that the script does it, and this only warns when sending to Google keeps failing. Until one of the two is set, the admin warns that nobody is notified |
| `RETENTION_DAYS` | DXD decides | Deletes applications older than this. Empty keeps them |
| `BACKUP_KEEP_DAYS` | no | Default 14 |

The API refuses to start with half-filled settings and says which one is missing in its log.

## 3. After the first deploy
1. Open `/admin`, sign in and scan the QR code with an authenticator app.
2. Add the other users, DXD as owner.
3. Check the first job offer (Barleben), which is there from the start. "Ponuka platí do" takes it off the site by itself.
4. Send a test application with all documents from a phone. Check it in the admin and delete it. With the script connected, also check and delete it in the sheet and in Drive.

## Temporary address
The site can run on any HTTPS address before the real domain is switched. HTTPS is required: the admin login does not work without it, and people send identity documents through the form.

1. Give `web` the temporary address in Coolify and set `PUBLIC_SITE_URL` to the same one.
2. Leave `APPS_SCRIPT_URL`, the three e-mail settings and `SITE_INDEXABLE` empty. The admin then warns that the sheet is not connected and that nobody is e-mailed.
3. Do not advertise the address yet. Test applications only, and delete them in the admin before launch.

Switching to the real domain, as the last step:

1. Before it: the e-mail notices or the script are set up, the privacy text is confirmed by DXD, the test applications are deleted.
2. In DNS, change only the records of the website (`@` and `www`) to the server. **Leave the e-mail records alone.**
3. In Coolify, put the new address on `web` and in `PUBLIC_SITE_URL`, set `SITE_INDEXABLE` to `true`, then redeploy. Data stays. Everyone signs in to the admin again, with the same password and code.

## The Google script
The server keeps its own copy of every application and also passes it to DXD's script in the script's own steps: `start` (row and Drive folder), `upload` for each document, `finish` (status "Nový" and the e-mails). The code is `apps/api/src/delivery.ts`.

- **Two scripts, do not mix them up.** The site uses only the separate project "DXD web – prihlášky". The project "DXD zivnostnici - registracia" runs DXD's contracts: never put its address in `APPS_SCRIPT_URL`, never run its `setup` and never make a new deployment there, because that changes its address and breaks the links for signing contracts.
- **Setting up the web script** (its `setup` and first deployment) happens only in its own project. Later changes go out through Manage deployments > Edit > New version, which keeps the address.
- **It works on real data.** Every finished application e-mails DXD. Test with your own phone number and delete the row and folder afterwards.
- **After a failure** the server continues where it stopped, for up to 6 hours, which is how long the script remembers an unfinished application.
- **"Skontroluj"** in the admin means that the script stopped answering at a point where the row may already exist. Look in the sheet for the name, then choose "Je tam celá" or "Poslať ako novú". The server never makes that choice itself, so it cannot create a second row.
- **Limit:** the script takes 5 applications per phone number in 6 hours. More are kept and sent later.
- **"Súhlas s ďalšími ponukami"** is always "Nie", because the website does not ask for it.

### Connecting it later
Without the script everything else works, and each application waits on the server. When `APPS_SCRIPT_URL` is set, **all of them are sent, also the ones already handled**, and the script e-mails DXD and each applicant who gave an e-mail. Before setting it, delete the applications that should not go there.

If the script has changed since, first compare its fields, documents and steps with `apps/api/src/delivery.ts`.

## Enquiries from companies
The German pages (`/de`, form at `/unternehmen`) save each enquiry on the server, where the admin shows it under "Dopyty firiem". With `INQUIRY_SCRIPT_URL` set, the server also passes it to DXD's script behind the sheet "DXD dopyty", in the same shape as the old website sent it. The script needs no change. Our side is `apps/api/src/inquiries.ts`.

- **It works on real data**, so a test enquiry makes a real row and probably real e-mails. Agree on it with DXD first.
- **When it is first set, all waiting enquiries are sent.** Delete test ones in the admin before that.
- **"Skontroluj"** means the script did not answer clearly. It cannot recognise a repeated enquiry, so look in the sheet for the company, then choose "Je tam celá" or "Poslať ako novú".
- `RETENTION_DAYS` does not cover enquiries. They stay until someone deletes them.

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
