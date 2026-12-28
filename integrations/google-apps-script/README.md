# Google Apps Script for applications

`Code.gs` receives each application from the website and does two things in DXD's Google account: adds a row to a sheet and creates a Drive folder with the applicant's documents. If the website sends the same application twice, it is still added only once.

Use it as a new script, or as a model when connecting DXD's current one. If the current script stays, its format goes into `buildPayload` in `apps/api/src/delivery.ts`.

## Setup (in DXD's Google account)
1. Create a sheet and a Drive folder for applicants. Copy the id of each from its address.
2. At https://script.google.com create a project and paste in `Code.gs`.
3. Project Settings > Script properties: add `SHEET_ID`, `FOLDER_ID` and `SECRET` (a long random text, for example from `openssl rand -hex 32`).
4. Choose the function `checkSetup`, press Run and allow access. The log shows the names of the sheet and the folder.
5. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
6. On the server set `APPS_SCRIPT_URL` to the address ending in `/exec` and `APPS_SCRIPT_SECRET` to the same `SECRET`.

"Anyone" is needed because the server has no Google account. The script refuses every request without the secret.

After changing the code, use Deploy > Manage deployments > Edit > New version, so the address stays the same.

The folder holds identity and business documents: share it only with people who handle applications.
