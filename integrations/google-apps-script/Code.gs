/**
 * Receives applications from the DXD website: one row in the sheet, one Drive folder per applicant.
 * Setup is described in README.md next to this file.
 *
 * Script properties (Project Settings > Script properties):
 *   SECRET     the same value as APPS_SCRIPT_SECRET on the server
 *   SHEET_ID   the long id from the sheet's address
 *   FOLDER_ID  the id of the Drive folder that will hold the applicants' folders
 */
var SHEET_NAME = 'Prihlášky z webu';
var HEADERS = ['Dátum', 'Meno', 'Telefón', 'Profesia', 'Ponuka', 'Číslo ponuky', 'Priečinok', 'Doklady', 'ID prihlášky'];
var KINDS = { cv: 'Životopis', a1: 'Formulár A1', tradeLicence: 'Živnostenský list' };

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var data = JSON.parse(e.postData.contents);
    var props = PropertiesService.getScriptProperties();
    var secret = props.getProperty('SECRET');
    if (!secret || data.secret !== secret) return answer({ ok: false, error: 'wrong secret' });
    if (!data.applicationId) return answer({ ok: false, error: 'applicationId missing' });

    // One at a time, so two applications never write the same row.
    lock.waitLock(60000);
    var sheet = openSheet(props.getProperty('SHEET_ID'));

    // The website repeats a delivery when it got no answer. The same application is never added twice.
    var known = findRow(sheet, data.applicationId);
    if (known) return answer({ ok: true, folderUrl: sheet.getRange(known, 7).getValue(), repeated: true });

    var folder = openFolder(DriveApp.getFolderById(props.getProperty('FOLDER_ID')), data);
    var files = data.files || [];
    files.forEach(function (f, i) {
      var name = (i + 1) + ' ' + (KINDS[f.kind] || f.kind) + ' - ' + f.name;
      if (folder.getFilesByName(name).hasNext()) return;
      folder.createFile(Utilities.newBlob(Utilities.base64Decode(f.base64), f.mimeType, name));
    });

    var labels = files.map(function (f) { return KINDS[f.kind] || f.kind; })
      .filter(function (x, i, all) { return all.indexOf(x) === i; }).join(', ');
    var row = sheet.getLastRow() + 1;
    var range = sheet.getRange(row, 1, 1, HEADERS.length);
    // Plain text, so "+421..." stays a phone number and nothing an applicant types can become a formula.
    range.setNumberFormat('@');
    range.setValues([[
      Utilities.formatDate(new Date(data.createdAt), 'Europe/Bratislava', 'dd.MM.yyyy HH:mm'),
      data.name, data.phone, data.profession, data.jobTitle, data.jobRef, folder.getUrl(), labels, data.applicationId
    ].map(function (v) { return String(v || ''); })]);
    SpreadsheetApp.flush();
    return answer({ ok: true, folderUrl: folder.getUrl() });
  } catch (err) {
    return answer({ ok: false, error: String(err && err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

function openSheet(id) {
  var book = SpreadsheetApp.openById(id);
  var sheet = book.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function findRow(sheet, applicationId) {
  if (sheet.getLastRow() < 2) return 0;
  var cell = sheet.getRange(2, HEADERS.length, sheet.getLastRow() - 1, 1)
    .createTextFinder(applicationId).matchCase(true).matchEntireCell(true).findNext();
  return cell ? cell.getRow() : 0;
}

/** Reuses the folder of an earlier attempt that stopped halfway. */
function openFolder(parent, data) {
  var name = [data.name, data.jobRef || data.profession, data.applicationId].join(' - ').replace(/[\/\\]/g, ' ');
  var existing = parent.getFoldersByName(name);
  return existing.hasNext() ? existing.next() : parent.createFolder(name);
}

function answer(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/** Run once by hand from the editor: grants the permissions and checks that the sheet and folder open. */
function checkSetup() {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SECRET')) throw new Error('SECRET is missing');
  Logger.log('Sheet: ' + openSheet(props.getProperty('SHEET_ID')).getParent().getName());
  Logger.log('Folder: ' + DriveApp.getFolderById(props.getProperty('FOLDER_ID')).getName());
}
