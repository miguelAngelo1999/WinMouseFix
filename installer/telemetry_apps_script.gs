/**
 * Mac Mouse Fix for Windows - Telemetry Receiver (Google Apps Script)
 *
 * Deployment setup (no hardcoded secrets):
 *   1. Open a Google Sheet and go to Extensions -> Apps Script, OR create a
 *      standalone Apps Script and set Script Property `SPREADSHEET_ID`.
 *   2. Optionally set Script Property `SHEET_NAME` (default: `Events`).
 *   3. Deploy -> New deployment -> Web app:
 *        - Execute as: Me
 *        - Who has access: Anyone
 *   4. Paste the resulting `/exec` Web App URL into Mac Mouse Fix's telemetry
 *      endpoint configuration (never commit private URLs to source control).
 *
 * Expected POST JSON payload:
 *   {
 *     "uuid": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
 *     "version": "1.0.0",
 *     "os": "Windows 11 ...",
 *     "arch": "ARM64",
 *     "channel": "stable",
 *     "installScope": "all-users",
 *     "events": [
 *       { "ts": "2026-12-26T14:00:00.000Z", "event": "op", "cat": "app-start", "msg": "...", "extra": {} }
 *     ]
 *   }
 */

var MAX_EVENTS_PER_BATCH = 250;
var MAX_CELL_CHARS = 2000;
var DEFAULT_SHEET_NAME = 'Events';
var HEADER_ROW = [
  'ReceivedUtc',
  'EventTs',
  'Uuid',
  'Version',
  'Channel',
  'Os',
  'Arch',
  'InstallScope',
  'Event',
  'Category',
  'Message',
  'ExtraJson'
];

function doGet() {
  return jsonResponse({ ok: true, service: 'mmf-windows-telemetry' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    return jsonResponse({ ok: false, error: 'busy' });
  }

  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'empty_body' });
    }

    var payload;
    try {
      payload = JSON.parse(e.postData.contents);
    } catch (parseErr) {
      return jsonResponse({ ok: false, error: 'invalid_json' });
    }

    if (!payload || !Array.isArray(payload.events)) {
      return jsonResponse({ ok: false, error: 'missing_events' });
    }

    var events = payload.events.slice(0, MAX_EVENTS_PER_BATCH);
    if (events.length === 0) {
      return jsonResponse({ ok: true, accepted: 0 });
    }

    var sheet = getTargetSheet();
    var receivedUtc = new Date().toISOString();
    var uuid = sanitizeCell(payload.uuid, 64);
    var version = sanitizeCell(payload.version, 48);
    var channel = sanitizeCell(payload.channel || 'stable', 24);
    var os = sanitizeCell(payload.os, 128);
    var arch = sanitizeCell(payload.arch, 24);
    var installScope = sanitizeCell(payload.installScope || '', 32);

    var rows = [];
    for (var i = 0; i < events.length; i++) {
      var ev = events[i] || {};
      var extraStr = '';
      if (ev.extra && typeof ev.extra === 'object') {
        try {
          extraStr = JSON.stringify(ev.extra);
        } catch (serErr) {
          extraStr = '{}';
        }
      }
      rows.push([
        receivedUtc,
        sanitizeCell(ev.ts, 48),
        uuid,
        version,
        channel,
        os,
        arch,
        installScope,
        sanitizeCell(ev.event, 32),
        sanitizeCell(ev.cat, 64),
        sanitizeCell(ev.msg, 500),
        sanitizeCell(extraStr, MAX_CELL_CHARS)
      ]);
    }

    var startRow = sheet.getLastRow() + 1;
    sheet.getRange(startRow, 1, rows.length, HEADER_ROW.length).setValues(rows);

    return jsonResponse({ ok: true, accepted: rows.length });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function getTargetSheet() {
  var props = PropertiesService.getScriptProperties();
  var spreadsheetId = props.getProperty('SPREADSHEET_ID');
  var sheetName = props.getProperty('SHEET_NAME') || DEFAULT_SHEET_NAME;

  var ss = spreadsheetId
    ? SpreadsheetApp.openById(spreadsheetId)
    : SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('No bound spreadsheet found and SPREADSHEET_ID script property is not set.');
  }

  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADER_ROW.length).setValues([HEADER_ROW]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function sanitizeCell(value, maxLen) {
  if (value === null || value === undefined) {
    return '';
  }
  var s = String(value);
  if (maxLen && s.length > maxLen) {
    s = s.substring(0, maxLen) + '...';
  }
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR).
  if (s.length > 0) {
    var first = s.charAt(0);
    if (first === '=' || first === '+' || first === '-' || first === '@' || first === '\t' || first === '\r') {
      s = "'" + s;
    }
  }
  return s;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
