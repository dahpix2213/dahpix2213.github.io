/**
 * Swipe & Decide – Speicher-Backend (Google Apps Script, kostenlos)
 * -------------------------------------------------------------------------
 * Nimmt bereits im Browser verschlüsselte Fragebögen entgegen und legt sie
 * als Zeile in dieser Google-Tabelle ab. Das Script sieht nur Chiffretext –
 * entschlüsseln kann nur admin.html mit dem Admin-Passwort.
 *
 * Einrichtung: siehe SETUP.md im Repo.
 */

// Aus admin.html → Ersteinrichtung kopieren. Ohne Token werden keine Daten ausgeliefert.
const READ_TOKEN = 'HIER_LESE_TOKEN_EINFUEGEN';

// Nur nötig, wenn das Script NICHT über „Erweiterungen → Apps Script“ aus der Tabelle
// heraus angelegt wurde (eigenständiges Projekt auf script.google.com):
// ID aus der Tabellen-URL eintragen: docs.google.com/spreadsheets/d/<ID>/edit
const SPREADSHEET_ID = '';

const SHEET_NAME  = 'Antworten';
const MAX_ROWS    = 1000;    // Schutz gegen Spam: 50 Personen × 2 Befragungen passen locker
const MAX_PAYLOAD = 40000;   // Zeichen pro Datensatz
const B64 = /^[A-Za-z0-9+/]+={0,2}$/;

function sheet_() {
  const ss = SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/** Neuer verschlüsselter Datensatz (POST, Body = JSON als text/plain). */
function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) || '';
    if (raw.length > MAX_PAYLOAD) return json_({ ok: false, error: 'invalid' });
    const p = JSON.parse(raw);
    const valid = p && p.v === 1 &&
      typeof p.k === 'string'  && B64.test(p.k)  && p.k.length  < 2000 &&
      typeof p.iv === 'string' && B64.test(p.iv) && p.iv.length < 40 &&
      typeof p.ct === 'string' && B64.test(p.ct);
    if (!valid) return json_({ ok: false, error: 'invalid' });

    const lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) return json_({ ok: false, error: 'busy' });
    try {
      const sh = sheet_();
      if (sh.getLastRow() >= MAX_ROWS) return json_({ ok: false, error: 'full' });
      // Nur Chiffretext speichern – keine IP, kein User-Agent.
      sh.appendRow([new Date(), JSON.stringify({ v: 1, k: p.k, iv: p.iv, ct: p.ct })]);
    } finally {
      lock.releaseLock();
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: 'server' });
  }
}

/** ?action=ping  → Erreichbarkeit;  ?action=list&token=… → alle Datensätze (verschlüsselt). */
function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || '';
  if (action === 'ping') return json_({ ok: true });
  if (action === 'list') {
    if (!READ_TOKEN || READ_TOKEN.indexOf('HIER_') === 0 || e.parameter.token !== READ_TOKEN) {
      return json_({ ok: false, error: 'forbidden' });
    }
    const sh = sheet_();
    const n = sh.getLastRow();
    const rows = n ? sh.getRange(1, 1, n, 2).getValues() : [];
    return json_({ ok: true, rows: rows.filter(r => r[1]).map(r => ({ ts: r[0], p: r[1] })) });
  }
  return json_({ ok: false, error: 'unknown' });
}
