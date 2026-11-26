/**
 * Wedstival video linker. A separate, standalone Apps Script project
 * (script.google.com > New project). Never deploy it. Run it by hand from the editor.
 *
 * It needs Drive access to share each video, which is why it lives apart from the
 * public lookup script (that one is limited to the master sheet only).
 *
 *   previewLinks()  shows the pairings in the Execution log. Changes nothing.
 *   applyLinks()    does the same pairing, then shares each file "anyone with the
 *                   link can view", renames it "<code> - <giver> [original name]",
 *                   and writes its link into Drive Video Link.
 *
 * Pairing rules:
 * 1. A file whose name starts with a household's code goes to that household.
 * 2. Every other unlinked video is paired, in file-name order (= recording order for
 *    phone files like IMG_1234.MOV), with rows that have Recorded? checked and no
 *    Drive link yet, in sheet order. This step only runs when the two counts match.
 */

const MASTER_SHEET_ID = '1z9DX93_sIz0DijQikud_e687SGe3eBEeJvPy7l8mR9A';

function previewLinks() {
  const plan = buildPlan_();
  console.log(describe_(plan));
}

function applyLinks() {
  const plan = buildPlan_();
  console.log(describe_(plan));
  plan.assignments.forEach(function (a) {
    a.file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    if (!a.byName) {
      const safeGiver = a.rec.giver.replace(/[\/\\:*?"<>|]/g, '-');
      a.file.setName(a.rec.code + ' - ' + safeGiver + ' [' + a.file.getName() + ']');
    }
    plan.sheet.getRange(a.rec.row, plan.linkCol).setValue(a.file.getUrl());
  });
  console.log('Linked ' + plan.assignments.length + ' video(s).');
}

function buildPlan_() {
  const ss = SpreadsheetApp.openById(MASTER_SHEET_ID);
  const cfg = {};
  ss.getSheetByName('Config').getDataRange().getValues().slice(1).forEach(function (r) {
    if (r[0]) cfg[String(r[0]).trim()] = r[1];
  });
  const folderId = String(cfg['Video folder ID'] || '').trim();
  if (!folderId) throw new Error('Put the Drive folder ID in Config (Video folder ID) first.');

  const sh = ss.getSheetByName('Thank-You Videos');
  const values = sh.getDataRange().getValues();
  const header = values[0];
  const col = function (name) {
    const i = header.indexOf(name);
    if (i < 0) throw new Error('Column "' + name + '" not found');
    return i;
  };
  const cGiver = col('Gift Giver'), cCode = col('Code'), cLink = col('Drive Video Link'), cRec = col('Recorded?');

  const rows = [], byCode = {}, linkedIds = {};
  for (let r = 1; r < values.length; r++) {
    const code = String(values[r][cCode]).trim().toLowerCase();
    if (!code) continue;
    const id = driveFileId_(values[r][cLink]);
    if (id) linkedIds[id] = true;
    const rec = { row: r + 1, code: code, giver: String(values[r][cGiver]), linked: !!id,
                  recorded: values[r][cRec] === true, claimed: false };
    rows.push(rec);
    byCode[code] = rec;
  }

  const files = [];
  const it = DriveApp.getFolderById(folderId).getFiles();
  while (it.hasNext()) {
    const f = it.next();
    if (f.getMimeType().indexOf('video/') === 0 && !linkedIds[f.getId()]) files.push(f);
  }
  files.sort(function (a, b) {
    return a.getName().localeCompare(b.getName(), undefined, { numeric: true, sensitivity: 'base' });
  });

  const assignments = [], unnamed = [];
  files.forEach(function (f) {
    const m = f.getName().toLowerCase().match(/^([a-z0-9]{6})(?![a-z0-9])/);
    const rec = m ? byCode[m[1]] : null;
    if (rec && !rec.linked && !rec.claimed) {
      rec.claimed = true;
      assignments.push({ rec: rec, file: f, byName: true });
    } else {
      unnamed.push(f);
    }
  });

  const waiting = rows.filter(function (r) { return r.recorded && !r.linked && !r.claimed; });
  let note = '';
  if (unnamed.length && unnamed.length === waiting.length) {
    unnamed.forEach(function (f, i) { assignments.push({ rec: waiting[i], file: f, byName: false }); });
  } else if (unnamed.length || waiting.length) {
    note = 'Not paired by order: ' + unnamed.length + ' unlinked video(s) in the folder vs ' +
      waiting.length + ' row(s) with Recorded? checked and no link. Make those match ' +
      '(delete retakes, fix checkboxes) or rename files to start with the code.';
  }
  return { sheet: sh, linkCol: cLink + 1, assignments: assignments, note: note };
}

function describe_(plan) {
  const lines = plan.assignments.map(function (a) {
    return (a.byName ? '[by name]  ' : '[by order] ') + a.file.getName() + '  ->  ' + a.rec.giver;
  });
  return (lines.length ? lines.join('\n') : 'Nothing to link.') +
    (plan.note ? '\n\n' + plan.note : '') +
    '\n\nCheck the first and last pairs. If the last one is right, nothing in between shifted.';
}

function driveFileId_(link) {
  const s = String(link || '');
  const m = s.match(/\/d\/([A-Za-z0-9_-]{20,})/) || s.match(/[?&]id=([A-Za-z0-9_-]{20,})/);
  return m ? m[1] : '';
}
