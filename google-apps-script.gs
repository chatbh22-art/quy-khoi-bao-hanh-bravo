/**
 * Google Apps Script — Backend đồng bộ cho website "Quỹ khối bảo hành Bravo"
 * Hướng dẫn nhanh:
 * 1. Tạo một Google Sheet mới (hoặc mở Sheet quản lý quỹ hiện có).
 * 2. Vào Tiện ích mở rộng (Extensions) -> Apps Script.
 * 3. Xóa code mặc định, dán toàn bộ file này vào và nhấn Lưu.
 * 4. Nhấn Triển khai (Deploy) -> Tùy chọn triển khai mới (New deployment) -> Loại: Ứng dụng web (Web app).
 *    - Thực thi dưới tên (Execute as): Tôi (Me)
 *    - Ai có quyền truy cập (Who has access): Bất kỳ ai (Anyone)
 * 5. Sao chép URL Web App (/exec) và dán vào mục "Đồng bộ Đám mây -> Google Sheets" trên website.
 */

const SHEET_TX = 'ThuChi';
const SHEET_PLAN = 'DuChi';
const SHEET_META = 'Meta';

const TX_HEADERS = ['id', 'type', 'date', 'category', 'title', 'amount', 'person', 'method', 'note', 'linkedPlanId', 'updatedAt'];
const PLAN_HEADERS = ['id', 'title', 'category', 'targetDate', 'plannedAmount', 'status', 'priority', 'owner', 'note', 'updatedAt'];
const META_HEADERS = ['key', 'value'];

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function ensureSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function formatDateCell(ss, val) {
  if (val instanceof Date) {
    return Utilities.formatDate(val, ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd');
  }
  return String(val || '').trim();
}

function getMetaMap(metaSheet) {
  const lastRow = metaSheet.getLastRow();
  const map = {};
  if (lastRow <= 1) return map;
  const rows = metaSheet.getRange(2, 1, lastRow - 1, 2).getValues();
  rows.forEach(r => {
    const k = String(r[0] || '').trim();
    if (k) map[k] = String(r[1] === undefined || r[1] === null ? '' : r[1]);
  });
  return map;
}

function setMetaMap(metaSheet, map) {
  const entries = Object.keys(map).map(k => [k, String(map[k] === undefined || map[k] === null ? '' : map[k])]);
  metaSheet.clearContents();
  metaSheet.getRange(1, 1, 1, 2).setValues([META_HEADERS]).setFontWeight('bold');
  metaSheet.setFrozenRows(1);
  if (entries.length > 0) {
    metaSheet.getRange(2, 1, entries.length, 2).setNumberFormat('@').setValues(entries);
  }
}

function safeJsonParse(str, fallback) {
  try {
    return str ? JSON.parse(str) : fallback;
  } catch (err) {
    return fallback;
  }
}

function readCurrentState(ss) {
  const txSheet = ensureSheet(ss, SHEET_TX, TX_HEADERS);
  const planSheet = ensureSheet(ss, SHEET_PLAN, PLAN_HEADERS);
  const metaSheet = ensureSheet(ss, SHEET_META, META_HEADERS);
  const meta = getMetaMap(metaSheet);

  const transactions = [];
  const txLastRow = txSheet.getLastRow();
  if (txLastRow > 1) {
    const rows = txSheet.getRange(2, 1, txLastRow - 1, TX_HEADERS.length).getValues();
    rows.forEach(r => {
      if (!r[0]) return;
      transactions.push({
        id: String(r[0]),
        type: r[1] === 'income' ? 'income' : 'expense',
        date: formatDateCell(ss, r[2]),
        category: String(r[3] || ''),
        title: String(r[4] || ''),
        amount: Math.max(0, Math.round(Number(r[5]) || 0)),
        person: String(r[6] || ''),
        method: r[7] === 'cash' ? 'cash' : 'bank',
        note: String(r[8] || ''),
        linkedPlanId: r[9] ? String(r[9]) : null,
        updatedAt: Number(r[10]) || 0
      });
    });
  }

  const plans = [];
  const planLastRow = planSheet.getLastRow();
  if (planLastRow > 1) {
    const rows = planSheet.getRange(2, 1, planLastRow - 1, PLAN_HEADERS.length).getValues();
    rows.forEach(r => {
      if (!r[0]) return;
      plans.push({
        id: String(r[0]),
        title: String(r[1] || ''),
        category: String(r[2] || ''),
        targetDate: formatDateCell(ss, r[3]),
        plannedAmount: Math.max(0, Math.round(Number(r[4]) || 0)),
        status: String(r[5] || 'planned'),
        priority: String(r[6] || 'medium'),
        owner: String(r[7] || ''),
        note: String(r[8] || ''),
        updatedAt: Number(r[9]) || 0
      });
    });
  }

  return {
    meta,
    state: {
      fundName: meta.fundName || 'Quỹ khối bảo hành Bravo',
      version: Number(meta.version || 0),
      updatedAt: meta.updatedAt || '',
      transactions,
      plans,
      deletedTxIds: safeJsonParse(meta.deletedTxIds, {}),
      deletedPlanIds: safeJsonParse(meta.deletedPlanIds, {})
    }
  };
}

function writeSheetRows(sheet, headers, rows, textCols, currencyCols) {
  sheet.clearContents();
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  sheet.setFrozenRows(1);
  if (rows.length > 0) {
    textCols.forEach(colIdx => {
      sheet.getRange(2, colIdx, rows.length, 1).setNumberFormat('@');
    });
    currencyCols.forEach(colIdx => {
      sheet.getRange(2, colIdx, rows.length, 1).setNumberFormat('#,##0');
    });
    sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  }
}

function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const txSheet = ensureSheet(ss, SHEET_TX, TX_HEADERS);
    const planSheet = ensureSheet(ss, SHEET_PLAN, PLAN_HEADERS);
    const metaSheet = ensureSheet(ss, SHEET_META, META_HEADERS);
    const meta = getMetaMap(metaSheet);

    const paramSecret = String((e && e.parameter && e.parameter.secret) || '');
    if (meta.secret && meta.secret !== paramSecret) {
      return jsonResponse({ ok: false, error: 'WRONG_SECRET', message: 'Mã bảo mật Google Sheets không đúng.' });
    }

    const currentVersion = Number(meta.version || 0);
    const isEmpty = currentVersion === 0 && txSheet.getLastRow() <= 1 && planSheet.getLastRow() <= 1;
    if (isEmpty) {
      return jsonResponse({ ok: true, empty: true, version: 0, updatedAt: null, data: null });
    }

    const { state } = readCurrentState(ss);
    return jsonResponse({
      ok: true,
      empty: false,
      version: currentVersion,
      updatedAt: meta.updatedAt || '',
      data: state
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: 'SERVER_ERROR', message: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const txSheet = ensureSheet(ss, SHEET_TX, TX_HEADERS);
    const planSheet = ensureSheet(ss, SHEET_PLAN, PLAN_HEADERS);
    const metaSheet = ensureSheet(ss, SHEET_META, META_HEADERS);
    const meta = getMetaMap(metaSheet);

    const payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const incomingSecret = String(payload.secret || '');
    const currentVersion = Number(meta.version || 0);

    if (meta.secret && meta.secret !== incomingSecret) {
      return jsonResponse({ ok: false, error: 'WRONG_SECRET', message: 'Mã bảo mật Google Sheets không đúng.' });
    }

    const baseVersion = Number(payload.baseVersion || 0);
    if (!payload.force && currentVersion > 0 && baseVersion !== currentVersion) {
      const { state } = readCurrentState(ss);
      return jsonResponse({
        ok: false,
        conflict: true,
        version: currentVersion,
        updatedAt: meta.updatedAt || '',
        data: state
      });
    }

    const data = payload.data || {};
    const transactions = Array.isArray(data.transactions) ? data.transactions : [];
    const plans = Array.isArray(data.plans) ? data.plans : [];

    const txRows = transactions.map(t => [
      String(t.id || ''),
      t.type === 'income' ? 'income' : 'expense',
      String(t.date || ''),
      String(t.category || ''),
      String(t.title || ''),
      Math.max(0, Math.round(Number(t.amount) || 0)),
      String(t.person || ''),
      t.method === 'cash' ? 'cash' : 'bank',
      String(t.note || ''),
      t.linkedPlanId ? String(t.linkedPlanId) : '',
      Number(t.updatedAt) || Date.now()
    ]);

    const planRows = plans.map(p => [
      String(p.id || ''),
      String(p.title || ''),
      String(p.category || ''),
      String(p.targetDate || ''),
      Math.max(0, Math.round(Number(p.plannedAmount) || 0)),
      String(p.status || 'planned'),
      String(p.priority || 'medium'),
      String(p.owner || ''),
      String(p.note || ''),
      Number(p.updatedAt) || Date.now()
    ]);

    writeSheetRows(txSheet, TX_HEADERS, txRows, [1, 3, 10], [6]);
    writeSheetRows(planSheet, PLAN_HEADERS, planRows, [1, 4], [5]);

    const nextVersion = currentVersion + 1;
    const nowIso = new Date().toISOString();
    const nextSecret = meta.secret ? meta.secret : (currentVersion === 0 ? incomingSecret : '');

    setMetaMap(metaSheet, {
      fundName: String(data.fundName || 'Quỹ khối bảo hành Bravo'),
      version: String(nextVersion),
      updatedAt: nowIso,
      secret: nextSecret,
      deletedTxIds: JSON.stringify(data.deletedTxIds || {}),
      deletedPlanIds: JSON.stringify(data.deletedPlanIds || {})
    });

    return jsonResponse({
      ok: true,
      version: nextVersion,
      updatedAt: nowIso
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: 'SERVER_ERROR', message: String(err) });
  } finally {
    lock.releaseLock();
  }
}
