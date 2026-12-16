/**
 * Google Apps Script — Backend đồng bộ 2 chiều cho "Quỹ khối bảo hành Bravo"
 * Tương thích trực tiếp với Google Sheet "Tiền quỹ phòng" (các tab Năm 2024, Năm 2025, Năm 2026).
 *
 * Hướng dẫn:
 * 1. Mở Google Sheet "Tiền quỹ phòng" -> Tiện ích mở rộng -> Apps Script.
 * 2. Dán toàn bộ mã này vào trình soạn thảo và bấm Lưu.
 * 3. Triển khai (Deploy) -> Tùy chọn triển khai mới -> Ứng dụng web:
 *    - Thực thi dưới tên: Tôi (Me)
 *    - Ai có quyền truy cập: Bất kỳ ai (Anyone)
 * 4. Dán URL Web App (/exec) vào mục "Quản trị & Google Sheet" trên trang Admin.
 */

const SHEET_TX = 'WebThuChi';
const SHEET_PLAN = 'WebDuChi';
const SHEET_META = 'WebMeta';

const DEFAULT_ADMIN_USER = 'Tiendtt';
const DEFAULT_ADMIN_HASH = '718475970b25cda138e7bfd430b28b38c12a9596176c83dcafb800fb5d669860';

const TX_HEADERS = ['id', 'type', 'date', 'category', 'title', 'amount', 'person', 'method', 'note', 'linkedPlanId', 'sheetOrder', 'updatedAt'];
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
  metaSheet.getRange(2, 1, lastRow - 1, 2).getValues().forEach(r => {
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

function parseVndNumber(val) {
  if (typeof val === 'number') return Math.round(val);
  const cleaned = String(val || '').replace(/[^\d-]/g, '');
  return cleaned ? Number(cleaned) : 0;
}

function normalizeLegacyDate(ss, val, sheetName) {
  if (val instanceof Date) {
    let iso = Utilities.formatDate(val, ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd');
    if (sheetName === 'Năm 2026' && iso.indexOf('2022-') === 0) {
      return { iso: '2026-' + iso.slice(5), noteSuffix: 'Ngày gốc trên sheet: ' + iso };
    }
    return { iso, noteSuffix: '' };
  }
  const s = String(val || '').trim();
  const parts = s.split(/[\/\.\-]/);
  if (parts.length !== 3) return { iso: '2026-01-01', noteSuffix: '' };
  const d = Number(parts[0]);
  const m = Number(parts[1]);
  let y = Number(parts[2]);
  if (parts[2].length === 2) y += 2000;
  let noteSuffix = '';
  if (sheetName === 'Năm 2026' && y === 2022) {
    noteSuffix = 'Ngày gốc trên sheet: ' + s;
    y = 2026;
  }
  return {
    iso: y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'),
    noteSuffix
  };
}

function importLegacyYearSheets(ss) {
  const sheetNames = ['Năm 2024', 'Năm 2025', 'Năm 2026'];
  const transactions = [];
  let order = 0;

  sheetNames.forEach(sheetName => {
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet || sheet.getLastRow() <= 1) return;
    const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 6).getValues();
    rows.forEach((r, idx) => {
      const thu = parseVndNumber(r[1]);
      const chi = parseVndNumber(r[2]);
      const du = parseVndNumber(r[3]);
      const title = String(r[4] || '').trim();
      const origNote = String(r[5] || '').trim();
      if (!r[0] && !thu && !chi && !title) return;

      if (idx === 0 && thu === 0 && chi === 0 && du > 0) {
        if (sheetName === 'Năm 2024') {
          order++;
          const dInfo = normalizeLegacyDate(ss, r[0], sheetName);
          transactions.push({
            id: 'gs-2024-open',
            type: 'income',
            date: dInfo.iso,
            category: 'Số dư kỳ trước chuyển sang',
            title: title || 'Tiền quỹ cuối năm 2023 chuyển sang',
            amount: du,
            person: '',
            method: 'bank',
            note: origNote || 'Số dư đầu kỳ từ Google Sheet Năm 2024',
            linkedPlanId: null,
            sheetOrder: order,
            updatedAt: Date.now()
          });
        }
        return;
      }

      const dInfo = normalizeLegacyDate(ss, r[0], sheetName);
      const note = [origNote, dInfo.noteSuffix].filter(Boolean).join(' · ');

      if (thu > 0) {
        order++;
        transactions.push({
          id: 'gs-' + sheetName.replace(/\D/g, '') + '-r' + (idx + 2) + (chi > 0 ? '-in' : ''),
          type: 'income',
          date: dInfo.iso,
          category: /tự quản/i.test(title) ? 'Thu quỹ tự quản' : (/doanh số/i.test(title) ? 'Thu quỹ doanh số' : (/thưởng/i.test(title) ? 'Thưởng tập thể / Khối BH' : 'Thu khác')),
          title,
          amount: thu,
          person: '',
          method: 'bank',
          note,
          linkedPlanId: null,
          sheetOrder: order,
          updatedAt: Date.now()
        });
      }
      if (chi > 0) {
        order++;
        transactions.push({
          id: 'gs-' + sheetName.replace(/\D/g, '') + '-r' + (idx + 2) + (thu > 0 ? '-out' : ''),
          type: 'expense',
          date: dInfo.iso,
          category: /du lịch|phan thiết|làng nổi|lagi|đồi cát/i.test(title)
            ? 'Du lịch / Team building'
            : (/(\btc\b|\bovt\b|\btcns\b|tăng ca)/i.test(title)
              ? 'Hỗ trợ tăng ca (TC/OVT)'
              : (/văn nghệ/i.test(title)
                ? 'Hỗ trợ Team văn nghệ'
                : (/phúng|viếng|thai sản|nghỉ sinh|em bé|thăm|hậu phẫu|nằm viện|đám cưới/i.test(title)
                  ? 'Thăm hỏi / Thai sản / Hiếu hỉ'
                  : (/sinh nhật|bánh gato/i.test(title)
                    ? 'Sinh nhật / Quà tặng / Sự kiện'
                    : (/thuế|tncn/i.test(title) ? 'Thuế / Chi khác' : 'Liên hoan / Ăn uống'))))),
          title,
          amount: chi,
          person: '',
          method: 'bank',
          note,
          linkedPlanId: null,
          sheetOrder: order,
          updatedAt: Date.now()
        });
      }
    });
  });

  if (transactions.length === 0) return null;
  return {
    fundName: 'Quỹ khối bảo hành Bravo',
    version: 1,
    updatedAt: new Date().toISOString(),
    transactions,
    plans: [],
    deletedTxIds: {},
    deletedPlanIds: {}
  };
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
    rows.forEach((r, idx) => {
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
        sheetOrder: Number(r[10]) || (idx + 1),
        updatedAt: Number(r[11]) || 0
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

function verifyAdminCredentials(meta, adminUser, adminPassHash) {
  const expectedUser = (meta.adminUser || DEFAULT_ADMIN_USER).trim().toLowerCase();
  const expectedHash = (meta.adminPassHash || DEFAULT_ADMIN_HASH).trim().toLowerCase();
  const inUser = String(adminUser || '').trim().toLowerCase();
  const inHash = String(adminPassHash || '').trim().toLowerCase();
  return inUser === expectedUser && inHash === expectedHash;
}

function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const txSheet = ensureSheet(ss, SHEET_TX, TX_HEADERS);
    const planSheet = ensureSheet(ss, SHEET_PLAN, PLAN_HEADERS);
    const metaSheet = ensureSheet(ss, SHEET_META, META_HEADERS);
    const meta = getMetaMap(metaSheet);

    const paramSecret = String((e && e.parameter && e.parameter.secret) || '');
    if (meta.readSecret && meta.readSecret !== paramSecret) {
      return jsonResponse({ ok: false, error: 'WRONG_SECRET', message: 'Mã bảo mật đọc dữ liệu không đúng.' });
    }

    const currentVersion = Number(meta.version || 0);
    const isEmpty = currentVersion === 0 && txSheet.getLastRow() <= 1 && planSheet.getLastRow() <= 1;

    if (isEmpty) {
      const legacy = importLegacyYearSheets(ss);
      if (legacy) {
        return jsonResponse({
          ok: true,
          empty: false,
          migratedFromYearSheets: true,
          version: 1,
          updatedAt: legacy.updatedAt,
          data: legacy
        });
      }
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
    const action = String(payload.action || 'write');

    if (!verifyAdminCredentials(meta, payload.adminUser, payload.adminPassHash)) {
      return jsonResponse({ ok: false, error: 'WRONG_ADMIN_CREDENTIALS', message: 'Sai tài khoản hoặc mật khẩu Admin.' });
    }

    if (action === 'verify_admin') {
      return jsonResponse({ ok: true, adminUser: meta.adminUser || DEFAULT_ADMIN_USER });
    }

    if (action === 'change_password') {
      const nextHash = String(payload.newAdminPassHash || '').trim().toLowerCase();
      if (!/^[a-f0-9]{64}$/.test(nextHash)) {
        return jsonResponse({ ok: false, error: 'INVALID_HASH', message: 'Mật khẩu mới không hợp lệ.' });
      }
      meta.adminUser = meta.adminUser || DEFAULT_ADMIN_USER;
      meta.adminPassHash = nextHash;
      setMetaMap(metaSheet, meta);
      return jsonResponse({ ok: true, message: 'Đã cập nhật mật khẩu Admin trên Google Sheets.' });
    }

    const currentVersion = Number(meta.version || 0);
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

    const txRows = transactions.map((t, idx) => [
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
      Number(t.sheetOrder) || (idx + 1),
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

    writeSheetRows(txSheet, TX_HEADERS, txRows, [1, 3, 10], [6, 11]);
    writeSheetRows(planSheet, PLAN_HEADERS, planRows, [1, 4], [5]);

    const nextVersion = Math.max(currentVersion + 1, 2);
    const nowIso = new Date().toISOString();

    setMetaMap(metaSheet, {
      fundName: String(data.fundName || 'Quỹ khối bảo hành Bravo'),
      version: String(nextVersion),
      updatedAt: nowIso,
      adminUser: meta.adminUser || DEFAULT_ADMIN_USER,
      adminPassHash: meta.adminPassHash || DEFAULT_ADMIN_HASH,
      readSecret: payload.readSecret !== undefined ? String(payload.readSecret || '') : (meta.readSecret || ''),
      deletedTxIds: JSON.stringify(data.deletedTxIds || {}),
      deletedPlanIds: JSON.stringify(data.deletedPlanIds || {})
    });

    return jsonResponse({ ok: true, version: nextVersion, updatedAt: nowIso });
  } catch (err) {
    return jsonResponse({ ok: false, error: 'SERVER_ERROR', message: String(err) });
  } finally {
    lock.releaseLock();
  }
}
