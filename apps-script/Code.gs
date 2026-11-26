/**
 * @OnlyCurrentDoc
 *
 * Wedstival thank-you lookup. Bound to the master sheet and limited to it
 * (the line above means this script can't open any other file or touch Drive).
 *
 * Deployed as a web app (Execute as: Me, Who has access: Anyone). The page at
 * thanks.nickandteagan.com calls it and gets back a small JSON answer:
 *   ?code=<code>            -> greeting + video for that household, logs a "video" scan
 *   ?to=album[&code=<code>] -> the photo album link, logs an "album" scan
 * (Not ?c=: Apps Script reserves the parameter names c and sid.)
 *   add &test=1          -> same answer, nothing logged
 *
 * It only ever returns: state, greeting, signed, fileId, shape, albumUrl.
 */

const SHEET_RECIPIENTS = 'Thank-You Videos';
const SHEET_SCANS = 'Scans';
const SHEET_CONFIG = 'Config';
const CODE_PATTERN = /^[a-z0-9]{6}$/;

function doGet(e) {
  const p = (e && e.parameter) || {};
  const code = String(p.code || '').trim().toLowerCase();
  const validCode = CODE_PATTERN.test(code);
  const isTest = p.test === '1';
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const cfg = readConfig_(ss);
  const albumUrl = String(cfg['Photo album URL'] || '');
  let out;

  if (String(p.to || '').toLowerCase() === 'album') {
    const rec = validCode ? findRecipient_(ss, code) : null;
    if (!isTest) logScan_(ss, rec ? code : '', rec ? rec.giver : '', 'album');
    out = albumUrl ? { state: 'album', albumUrl: albumUrl } : { state: 'noalbum' };
  } else {
    const rec = validCode ? findRecipient_(ss, code) : null;
    if (!rec) {
      out = { state: 'notfound', signed: cfg['Signed'] || '' };
    } else {
      if (!isTest) logScan_(ss, code, rec.giver, 'video');
      const fileId = driveFileId_(rec.videoLink);
      out = {
        state: fileId ? 'video' : 'pending',
        greeting: rec.greeting || rec.giver,
        signed: cfg['Signed'] || '',
        fileId: fileId,
        shape: String(cfg['Video shape'] || '').toLowerCase() === 'landscape' ? 'landscape' : 'portrait',
        albumUrl: albumUrl ? 'yes' : ''
      };
    }
  }

  return ContentService.createTextOutput(JSON.stringify(out))
    .setMimeType(ContentService.MimeType.JSON);
}

function readConfig_(ss) {
  const rows = ss.getSheetByName(SHEET_CONFIG).getDataRange().getValues();
  const cfg = {};
  rows.slice(1).forEach(function (r) {
    if (r[0]) cfg[String(r[0]).trim()] = typeof r[1] === 'string' ? r[1].trim() : r[1];
  });
  return cfg;
}

function findRecipient_(ss, code) {
  const sh = ss.getSheetByName(SHEET_RECIPIENTS);
  const values = sh.getDataRange().getValues();
  const header = values[0];
  const col = function (name) {
    const i = header.indexOf(name);
    if (i < 0) throw new Error('Column "' + name + '" not found on ' + SHEET_RECIPIENTS);
    return i;
  };
  const cGiver = col('Gift Giver'), cCode = col('Code'), cGreet = col('Greeting'), cLink = col('Drive Video Link');
  for (let r = 1; r < values.length; r++) {
    if (String(values[r][cCode]).trim().toLowerCase() === code) {
      return {
        giver: String(values[r][cGiver]),
        greeting: String(values[r][cGreet]),
        videoLink: String(values[r][cLink])
      };
    }
  }
  return null;
}

function logScan_(ss, code, giver, type) {
  ss.getSheetByName(SHEET_SCANS).appendRow([new Date(), code, giver, type]);
}

function driveFileId_(link) {
  const s = String(link || '');
  const m = s.match(/\/d\/([A-Za-z0-9_-]{20,})/) || s.match(/[?&]id=([A-Za-z0-9_-]{20,})/);
  return m ? m[1] : '';
}
