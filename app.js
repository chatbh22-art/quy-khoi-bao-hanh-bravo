(function () {
  'use strict';

  const IS_ADMIN = window.BRAVO_MODE === 'admin';

  const LS_DATA_KEY = 'bravo_fund_live_v3';
  const LS_SYNC_CONFIG_KEY = 'bravo_fund_sync_config_v3';
  const LS_PENDING_KEY = 'bravo_fund_pending_v3';
  const LS_LOCAL_DIRTY_KEY = 'bravo_fund_local_dirty_v3';
  const LS_LAST_SYNC_KEY = 'bravo_fund_last_sync_v3';
  const LS_ADMIN_CRED_KEY = 'bravo_admin_cred_v3';
  const LS_ADMIN_SESSION_KEY = 'bravo_admin_session_v3';
  const SS_ADMIN_SESSION_KEY = 'bravo_admin_session_temp_v3';

  const IDB_NAME = 'BravoFundLiveDB_v3';
  const IDB_STORE = 'kv';

  const SOURCE_SHEET_ID = '1OxxI96ZBoqeqzt8EiXNgD2MAJ3al3W9qk8YYegD2TTE';
  const SOURCE_SHEET_URL = `https://docs.google.com/spreadsheets/d/${SOURCE_SHEET_ID}/edit`;
  const DEFAULT_CLOUD_SYNC_URL = '';

  const HASH_PREFIX = 'bravo-bh-admin-v1:';
  const DEFAULT_ADMIN_USERNAME = 'Tiendtt';
  const DEFAULT_ADMIN_HASH = '718475970b25cda138e7bfd430b28b38c12a9596176c83dcafb800fb5d669860';

  const INCOME_CATEGORIES = [
    'Thu quỹ tự quản',
    'Thu quỹ doanh số',
    'Thưởng tập thể / Khối BH',
    'Công ty hỗ trợ / Khách hàng biếu',
    'Số dư kỳ trước chuyển sang',
    'Thu khác'
  ];

  const EXPENSE_CATEGORIES = [
    'Du lịch / Team building',
    'Liên hoan / Ăn uống',
    'Hỗ trợ tăng ca (TC/OVT)',
    'Hỗ trợ Team văn nghệ',
    'Thăm hỏi / Thai sản / Hiếu hỉ',
    'Sinh nhật / Quà tặng / Sự kiện',
    'Thuế / Chi khác'
  ];

  const PLAN_STATUS_META = {
    planned: { label: 'Dự kiến', badgeClass: 'badge-muted' },
    approved: { label: 'Đã duyệt', badgeClass: 'badge-primary' },
    in_progress: { label: 'Đang thực hiện', badgeClass: 'badge-warning' },
    completed: { label: 'Đã chi', badgeClass: 'badge-success' },
    cancelled: { label: 'Đã hủy', badgeClass: 'badge-error' }
  };

  const PRIORITY_META = {
    high: { label: 'Ưu tiên cao', badgeClass: 'badge-error' },
    medium: { label: 'Trung bình', badgeClass: 'badge-warning' },
    low: { label: 'Thấp', badgeClass: 'badge-muted' }
  };

  const ACTIVE_PLAN_STATUSES = ['planned', 'approved', 'in_progress'];

  const CHART_COLORS = [
    'var(--chart-1)',
    'var(--chart-2)',
    'var(--chart-3)',
    'var(--chart-4)',
    'var(--chart-5)',
    'var(--chart-6)'
  ];

  const GAS_SCRIPT_SNIPPET = [
    'const SHEET_TX = "WebThuChi";',
    'const SHEET_PLAN = "WebDuChi";',
    'const SHEET_META = "WebMeta";',
    'const DEFAULT_ADMIN_USER = "Tiendtt";',
    `const DEFAULT_ADMIN_HASH = "${DEFAULT_ADMIN_HASH}";`,
    '// Toàn bộ mã đầy đủ nằm trong tệp google-apps-script.gs của kho mã nguồn:',
    '// https://github.com/chatbh22-art/quy-khoi-bao-hanh-bravo/blob/main/google-apps-script.gs'
  ].join('\n');

  // Pure JS SHA-256 (works across HTTP/HTTPS/offline without crypto.subtle constraints)
  function sha256Hex(str) {
    const bytes = new TextEncoder().encode(String(str));
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const l = bytes.length;
    const bitLen = l * 8;
    const paddedLen = Math.ceil((l + 9) / 64) * 64;
    const buf = new Uint8Array(paddedLen);
    buf.set(bytes);
    buf[l] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
    dv.setUint32(paddedLen - 4, bitLen >>> 0, false);
    const w = new Uint32Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let i = 0; i < paddedLen; i += 64) {
      for (let t = 0; t < 16; t++) w[t] = dv.getUint32(i + t * 4, false);
      for (let t = 16; t < 64; t++) {
        const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let t = 0; t < 64; t++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + K[t] + w[t]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    return H.map(x => x.toString(16).padStart(8, '0')).join('');
  }

  function hashAdminCredential(username, password) {
    return sha256Hex(`${HASH_PREFIX}${String(username || '').trim().toLowerCase()}:${String(password || '')}`);
  }

  // IndexedDB & Storage Helpers
  function openIdb() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB error'));
    });
  }

  async function idbGet(key) {
    try {
      const db = await openIdb();
      return await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result !== undefined ? req.result : null);
        req.onerror = () => resolve(null);
      });
    } catch (err) {
      return null;
    }
  }

  async function idbSet(key, value) {
    try {
      const db = await openIdb();
      await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(value, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch (err) {}
  }

  function lsGetJson(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  function lsSetJson(key, val) {
    try {
      if (val === null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (err) {
      return false;
    }
  }

  function ssGetJson(key) {
    try {
      const raw = window.sessionStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  function ssSetJson(key, val) {
    try {
      if (val === null) window.sessionStorage.removeItem(key);
      else window.sessionStorage.setItem(key, JSON.stringify(val));
    } catch (err) {}
  }

  // Empty data template (NO demo transactions or plans)
  function createEmptyFundData() {
    return {
      fundName: 'Quỹ khối bảo hành Bravo',
      sourceSpreadsheetId: SOURCE_SHEET_ID,
      sourceSpreadsheetName: 'Tiền quỹ phòng',
      version: 0,
      updatedAt: '',
      deletedTxIds: {},
      deletedPlanIds: {},
      transactions: [],
      plans: []
    };
  }

  function normalizeData(raw) {
    if (!raw || typeof raw !== 'object') return createEmptyFundData();
    const nowMs = Date.now();
    const transactions = Array.isArray(raw.transactions)
      ? raw.transactions.filter(t => t && typeof t === 'object' && (t.type === 'income' || t.type === 'expense'))
        .map((t, idx) => ({
          id: String(t.id || generateId('tx')),
          type: t.type === 'income' ? 'income' : 'expense',
          date: isValidDateStr(t.date) ? t.date : getTodayISO(),
          category: String(t.category || (t.type === 'income' ? 'Thu khác' : 'Thuế / Chi khác')),
          title: String(t.title || 'Khoản giao dịch'),
          amount: Math.max(0, Math.round(Number(t.amount) || 0)),
          person: String(t.person || ''),
          method: t.method === 'cash' ? 'cash' : 'bank',
          note: String(t.note || ''),
          linkedPlanId: t.type === 'expense' && t.linkedPlanId ? String(t.linkedPlanId) : null,
          sheetOrder: Number(t.sheetOrder) || (idx + 1),
          sourceSheet: String(t.sourceSheet || ''),
          updatedAt: Number(t.updatedAt) || nowMs
        }))
      : [];

    const plans = Array.isArray(raw.plans)
      ? raw.plans.filter(p => p && typeof p === 'object')
        .map(p => ({
          id: String(p.id || generateId('plan')),
          title: String(p.title || 'Kế hoạch dự chi'),
          category: String(p.category || 'Thuế / Chi khác'),
          targetDate: isValidDateStr(p.targetDate) ? p.targetDate : getTodayISO(),
          plannedAmount: Math.max(0, Math.round(Number(p.plannedAmount) || 0)),
          status: PLAN_STATUS_META[p.status] ? p.status : 'planned',
          priority: PRIORITY_META[p.priority] ? p.priority : 'medium',
          owner: String(p.owner || ''),
          note: String(p.note || ''),
          updatedAt: Number(p.updatedAt) || nowMs
        }))
      : [];

    return {
      fundName: String(raw.fundName || 'Quỹ khối bảo hành Bravo'),
      sourceSpreadsheetId: String(raw.sourceSpreadsheetId || SOURCE_SHEET_ID),
      sourceSpreadsheetName: String(raw.sourceSpreadsheetName || 'Tiền quỹ phòng'),
      version: Math.max(0, Math.round(Number(raw.version) || 0)),
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
      deletedTxIds: raw.deletedTxIds && typeof raw.deletedTxIds === 'object' ? raw.deletedTxIds : {},
      deletedPlanIds: raw.deletedPlanIds && typeof raw.deletedPlanIds === 'object' ? raw.deletedPlanIds : {},
      transactions,
      plans
    };
  }

  function normalizeSyncConfig(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (raw.provider === 'gas' && typeof raw.gasUrl === 'string' && raw.gasUrl.trim()) {
      return {
        provider: 'gas',
        gasUrl: raw.gasUrl.trim(),
        secret: String(raw.secret || '')
      };
    }
    if (raw.provider === 'vercel_api') {
      return {
        provider: 'vercel_api',
        apiUrl: String(raw.apiUrl || './api/fund'),
        serverProvider: String(raw.serverProvider || '')
      };
    }
    return null;
  }

  function getStoredAdminCred() {
    const raw = lsGetJson(LS_ADMIN_CRED_KEY);
    if (raw && typeof raw.username === 'string' && /^[a-f0-9]{64}$/i.test(raw.passHash || '')) {
      return { username: raw.username, passHash: raw.passHash.toLowerCase() };
    }
    return { username: DEFAULT_ADMIN_USERNAME, passHash: DEFAULT_ADMIN_HASH };
  }

  function persistAdminCred(cred) {
    lsSetJson(LS_ADMIN_CRED_KEY, cred);
    idbSet('adminCred', cred);
  }

  function validateAdminSessionObj(sess, cred) {
    if (!sess || typeof sess !== 'object') return null;
    if (!sess.username || !sess.passHash) return null;
    if (String(sess.username).trim().toLowerCase() !== cred.username.trim().toLowerCase()) return null;
    if (String(sess.passHash).toLowerCase() !== cred.passHash.toLowerCase()) return null;
    return sess;
  }

  // State Initialization
  let adminCred = getStoredAdminCred();
  let adminSession = IS_ADMIN
    ? (validateAdminSessionObj(lsGetJson(LS_ADMIN_SESSION_KEY), adminCred) ||
       validateAdminSessionObj(ssGetJson(SS_ADMIN_SESSION_KEY), adminCred))
    : null;

  let appData = (() => {
    const ls = lsGetJson(LS_DATA_KEY);
    return ls ? normalizeData(ls) : createEmptyFundData();
  })();

  let syncConfig = normalizeSyncConfig(lsGetJson(LS_SYNC_CONFIG_KEY)) ||
    (DEFAULT_CLOUD_SYNC_URL ? normalizeSyncConfig({ provider: 'gas', gasUrl: DEFAULT_CLOUD_SYNC_URL, secret: '' }) : null);
  let builtInCloudConfig = null;
  let serverCloudStatus = { checked: false, configured: false, provider: 'none' };
  let autoSaveFileHandle = null;
  let fullGasCodeCache = null;
  let localChangeSeq = 0;

  function getActiveCloudConfig() {
    return syncConfig || builtInCloudConfig;
  }

  const syncRuntime = {
    status: getActiveCloudConfig() ? 'idle' : 'local',
    pending: Boolean(lsGetJson(LS_PENDING_KEY)),
    lastSyncAt: lsGetJson(LS_LAST_SYNC_KEY) || null,
    lastError: '',
    loadingInitial: !lsGetJson(LS_DATA_KEY)
  };

  const uiState = {
    activeTab: 'overview',
    txFilters: { search: '', year: 'all', type: 'all', category: 'all', month: 'all', method: 'all', mobileExpanded: false },
    planFilters: { search: '', status: 'all', priority: 'all', mobileExpanded: false },
    reportPeriod: 'all',
    reportDonutType: 'expense',
    hoveredMonthKey: null,
    selectedDonutCat: null,
    hoveredOverviewMonth: null,
    loginError: '',
    loginShowPass: false
  };

  function canEdit() {
    return IS_ADMIN && Boolean(adminSession);
  }

  // Utilities
  const vndFormatter = new Intl.NumberFormat('vi-VN');

  function formatCurrency(amount) {
    const val = Math.round(Number(amount) || 0);
    const sign = val < 0 ? '-' : '';
    return `${sign}${vndFormatter.format(Math.abs(val))} ₫`;
  }

  function parseAmountInput(raw) {
    if (typeof raw === 'number') return Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : 0;
    const digits = String(raw || '').replace(/\D+/g, '');
    if (!digits) return 0;
    const num = Number(digits);
    return Number.isSafeInteger(num) ? num : Math.round(num);
  }

  function formatAmountInput(num) {
    const n = Math.max(0, Math.round(Number(num) || 0));
    return n > 0 ? vndFormatter.format(n) : '';
  }

  function attachCurrencyInputBehavior(inputEl, previewEl, errEl) {
    if (!inputEl) return;
    const updatePreview = (amt) => {
      if (previewEl) previewEl.textContent = formatCurrency(amt);
      if (errEl && amt > 0) errEl.classList.add('hidden');
    };
    inputEl.addEventListener('input', () => {
      const raw = inputEl.value;
      const selStart = typeof inputEl.selectionStart === 'number' ? inputEl.selectionStart : raw.length;
      const digitsBefore = raw.slice(0, selStart).replace(/\D/g, '').length;
      const amt = parseAmountInput(raw);
      const formatted = formatAmountInput(amt);
      if (inputEl.value !== formatted) {
        inputEl.value = formatted;
        if (typeof inputEl.setSelectionRange === 'function') {
          if (digitsBefore === 0) {
            inputEl.setSelectionRange(0, 0);
          } else {
            let count = 0;
            let newPos = formatted.length;
            for (let i = 0; i < formatted.length; i++) {
              if (/\d/.test(formatted[i])) {
                count++;
                if (count === digitsBefore) {
                  newPos = i + 1;
                  break;
                }
              }
            }
            inputEl.setSelectionRange(newPos, newPos);
          }
        }
      }
      updatePreview(amt);
    });
    updatePreview(parseAmountInput(inputEl.value));
  }

  function formatShortCurrency(amount) {
    const val = Number(amount) || 0;
    const abs = Math.abs(val);
    const sign = val < 0 ? '-' : '';
    if (abs >= 1000000) {
      const millions = (abs / 1000000).toFixed(abs % 1000000 === 0 ? 0 : 1).replace('.', ',');
      return `${sign}${millions} tr`;
    }
    if (abs >= 1000) {
      return `${sign}${Math.round(abs / 1000)} k`;
    }
    return `${sign}${abs}`;
  }

  function getTodayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function formatDate(dateStr) {
    if (!isValidDateStr(dateStr)) return dateStr || '—';
    const parts = dateStr.split('-');
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  function formatMonthLabel(monthKey) {
    if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return monthKey || '';
    const [y, m] = monthKey.split('-');
    return `T${Number(m)}/${y.slice(2)}`;
  }

  function formatMonthFull(monthKey) {
    if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return monthKey || '';
    const [y, m] = monthKey.split('-');
    return `Tháng ${m}/${y}`;
  }

  function formatClockTime(isoOrDate) {
    try {
      const d = new Date(isoOrDate);
      if (Number.isNaN(d.getTime())) return '';
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    } catch (err) {
      return '';
    }
  }

  function isValidDateStr(str) {
    return typeof str === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(str);
  }

  function getMonthKey(dateStr) {
    return typeof dateStr === 'string' && dateStr.length >= 7 ? dateStr.slice(0, 7) : '';
  }

  function getYearKey(dateStr) {
    return typeof dateStr === 'string' && dateStr.length >= 4 ? dateStr.slice(0, 4) : '';
  }

  function generateId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function encodeSharePayload(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let bin = '';
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeSharePayload(str) {
    const norm = str.replace(/-/g, '+').replace(/_/g, '/');
    const pad = norm.length % 4 === 0 ? '' : '='.repeat(4 - (norm.length % 4));
    const bin = atob(norm + pad);
    const bytes = Uint8Array.from(bin, ch => ch.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function computeDataSignature(data) {
    if (!data || typeof data !== 'object') return '';
    const txs = Array.isArray(data.transactions) ? data.transactions : [];
    const pls = Array.isArray(data.plans) ? data.plans : [];
    const delTxs = data.deletedTxIds && typeof data.deletedTxIds === 'object'
      ? Object.keys(data.deletedTxIds).sort().map(k => `${k}:${data.deletedTxIds[k]}`).join(',')
      : '';
    const delPls = data.deletedPlanIds && typeof data.deletedPlanIds === 'object'
      ? Object.keys(data.deletedPlanIds).sort().map(k => `${k}:${data.deletedPlanIds[k]}`).join(',')
      : '';
    const txSig = txs
      .map(t => `${t.id}|${t.type}|${t.date}|${t.amount}|${t.title}|${t.category}|${t.person || ''}|${t.method || ''}|${t.note || ''}|${t.linkedPlanId || ''}|${t.updatedAt || 0}`)
      .join(';');
    const plSig = pls
      .map(p => `${p.id}|${p.title}|${p.category}|${p.targetDate}|${p.plannedAmount}|${p.status}|${p.priority}|${p.owner || ''}|${p.note || ''}|${p.updatedAt || 0}`)
      .join(';');
    return `${txs.length}#${pls.length}#${delTxs}#${delPls}#${txSig}#${plSig}`;
  }

  // Persistence Helpers & Cross-Tab Sync
  let fundChannel = null;
  try {
    if ('BroadcastChannel' in window) {
      fundChannel = new BroadcastChannel('bravo_fund_channel_v3');
    }
  } catch (err) {}

  let warnedStorageBlocked = false;

  function broadcastLocalChange(kind = 'data') {
    try {
      if (fundChannel) fundChannel.postMessage({ kind, ts: Date.now() });
    } catch (err) {}
  }

  async function writeLocalBackupFileIfAttached(data) {
    if (!autoSaveFileHandle) return;
    try {
      const writable = await autoSaveFileHandle.createWritable();
      await writable.write(JSON.stringify(data, null, 2));
      await writable.close();
    } catch (err) {
      autoSaveFileHandle = null;
    }
  }

  function persistDataLocally(data, { markUpdated = true, scheduleCloud = true, broadcast = true } = {}) {
    const activeCfg = getActiveCloudConfig();
    if (markUpdated) {
      localChangeSeq++;
      const prevMs = Date.parse(data.updatedAt || '') || 0;
      data.updatedAt = new Date(Math.max(Date.now(), prevMs + 1)).toISOString();
      if (canEdit() && !activeCfg) {
        lsSetJson(LS_LOCAL_DIRTY_KEY, true);
      }
    }
    const lsOk = lsSetJson(LS_DATA_KEY, data);
    if (!lsOk && !warnedStorageBlocked) {
      warnedStorageBlocked = true;
      showToast('Trình duyệt đang hạn chế localStorage, hệ thống tự chuyển sang lưu qua IndexedDB.', 'warning');
    }
    idbSet('state', data);
    writeLocalBackupFileIfAttached(data);
    if (broadcast) {
      broadcastLocalChange('data');
    }

    if (scheduleCloud && activeCfg && canEdit()) {
      syncRuntime.pending = true;
      lsSetJson(LS_PENDING_KEY, true);
      idbSet('pendingSync', true);
      updateSyncStatusBar();
      triggerSyncDebounced();
    }
  }

  function persistSyncConfig(cfg) {
    syncConfig = normalizeSyncConfig(cfg);
    lsSetJson(LS_SYNC_CONFIG_KEY, syncConfig);
    idbSet('syncConfig', syncConfig);
    const activeCfg = getActiveCloudConfig();
    if (!activeCfg) {
      syncRuntime.status = 'local';
      syncRuntime.pending = false;
      syncRuntime.lastError = '';
      lsSetJson(LS_PENDING_KEY, false);
      idbSet('pendingSync', false);
    }
    broadcastLocalChange('syncConfig');
    updateSyncStatusBar();
  }

  function refreshFromLocalStorageIfNewer(options = {}) {
    const forceOnSigChange = Boolean(options && options.forceOnSigChange);
    const lsData = lsGetJson(LS_DATA_KEY);
    if (!lsData || typeof lsData !== 'object') return false;
    const normalizedLs = normalizeData(lsData);
    const nextTs = Date.parse(normalizedLs.updatedAt || '') || 0;
    const curTs = Date.parse(appData.updatedAt || '') || 0;
    const nextVer = Number(normalizedLs.version) || 0;
    const curVer = Number(appData.version) || 0;
    const nextSig = computeDataSignature(normalizedLs);
    const curSig = computeDataSignature(appData);
    const hasNewData =
      nextTs > curTs ||
      nextVer > curVer ||
      (curTs === 0 && normalizedLs.transactions.length > 0) ||
      ((forceOnSigChange || nextTs >= curTs) && nextSig !== curSig);
    if (hasNewData) {
      appData = normalizedLs;
      syncRuntime.loadingInitial = false;
      renderApp();
      return true;
    }
    return false;
  }

  async function refreshFromLocalStores(options = {}) {
    if (refreshFromLocalStorageIfNewer(options)) return true;
    const forceOnSigChange = Boolean(options && options.forceOnSigChange);
    const idbData = await idbGet('state');
    if (!idbData || typeof idbData !== 'object') return false;
    const normalizedIdb = normalizeData(idbData);
    const nextTs = Date.parse(normalizedIdb.updatedAt || '') || 0;
    const curTs = Date.parse(appData.updatedAt || '') || 0;
    const nextVer = Number(normalizedIdb.version) || 0;
    const curVer = Number(appData.version) || 0;
    const nextSig = computeDataSignature(normalizedIdb);
    const curSig = computeDataSignature(appData);
    if (
      nextTs > curTs ||
      nextVer > curVer ||
      (curTs === 0 && normalizedIdb.transactions.length > 0) ||
      ((forceOnSigChange || nextTs >= curTs) && nextSig !== curSig)
    ) {
      appData = normalizedIdb;
      lsSetJson(LS_DATA_KEY, appData);
      syncRuntime.loadingInitial = false;
      renderApp();
      return true;
    }
    return false;
  }

  function getCloudProviderLabel(cfg) {
    if (!cfg) return '';
    if (cfg.provider === 'vercel_api') {
      const p = cfg.serverProvider || serverCloudStatus.provider;
      if (p === 'upstash-redis') return 'Vercel Cloud (Redis)';
      if (p === 'github-store') return 'Vercel Cloud (GitHub Store)';
      if (p === 'supabase') return 'Vercel Cloud (Supabase)';
      if (p === 'gas-proxy') return 'Google Sheets (Vercel Cloud)';
      return 'Đám mây Vercel';
    }
    return 'Google Sheets';
  }

  function updateSyncStatusBar() {
    const dot = document.getElementById('sync-status-dot');
    const text = document.getElementById('sync-status-text');
    const syncNowBtn = document.getElementById('sync-now-btn');
    if (!dot || !text) return;

    const activeCfg = getActiveCloudConfig();
    if (syncNowBtn) syncNowBtn.classList.toggle('hidden', !activeCfg);

    if (syncRuntime.loadingInitial) {
      dot.style.backgroundColor = 'var(--primary)';
      text.textContent = 'Đang nạp dữ liệu thật từ Google Sheet Tiền quỹ phòng...';
      return;
    }

    if (!activeCfg) {
      dot.style.backgroundColor = 'var(--warning)';
      if (IS_ADMIN) {
        text.textContent = `Chỉ đang lưu trên trình duyệt này (chưa đồng bộ sang máy khác) · Mở tab "Quản trị & Google Sheet" để bật đồng bộ${autoSaveFileHandle ? ' · Tự ghi JSON' : ''}`;
      } else {
        text.textContent = 'Dữ liệu cục bộ trên trình duyệt này · Quản trị viên cần bật đồng bộ đám mây để mọi người xem chung';
      }
      return;
    }

    const label = getCloudProviderLabel(activeCfg);
    const timeStr = syncRuntime.lastSyncAt ? formatClockTime(syncRuntime.lastSyncAt) : '';
    if (syncRuntime.status === 'syncing') {
      dot.style.backgroundColor = 'var(--primary)';
      text.textContent = `Đang đồng bộ trực tiếp với ${label}...`;
    } else if (!navigator.onLine) {
      dot.style.backgroundColor = 'var(--warning)';
      text.textContent = syncRuntime.pending
        ? `Ngoại tuyến — đã lưu trên máy, chờ có mạng để đồng bộ ${label}`
        : 'Ngoại tuyến — đang hiển thị bản lưu bền vững trên máy';
    } else if (syncRuntime.status === 'error') {
      dot.style.backgroundColor = 'var(--error)';
      text.textContent = `Lỗi đồng bộ ${label}: ${syncRuntime.lastError || 'Kiểm tra lại kết nối'}`;
    } else if (syncRuntime.pending) {
      dot.style.backgroundColor = 'var(--warning)';
      text.textContent = `Đã lưu cục bộ — đang chờ đẩy lên ${label}`;
    } else {
      dot.style.backgroundColor = 'var(--success)';
      text.textContent = `Đã đồng bộ ${label}${timeStr ? ` lúc ${timeStr}` : ''} · Mọi thành viên dùng chung (v${appData.version || 1})`;
    }
  }

  // Cloud Sync (Built-in Vercel Cloud API & Google Apps Script)
  async function cloudFetchState(cfg) {
    if (!cfg) throw new Error('Chưa cấu hình đồng bộ đám mây.');
    if (cfg.provider === 'vercel_api') {
      const url = new URL(cfg.apiUrl || './api/fund', window.location.href);
      url.searchParams.set('t', String(Date.now()));
      const res = await fetch(url.toString(), { method: 'GET', cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error((json && (json.message || json.error)) || `HTTP ${res.status}`);
      return json;
    }
    if (cfg.provider !== 'gas') throw new Error('Nhà cung cấp đồng bộ không hợp lệ.');
    const url = new URL(cfg.gasUrl);
    if (cfg.secret) url.searchParams.set('secret', cfg.secret);
    url.searchParams.set('t', String(Date.now()));
    const res = await fetch(url.toString(), { method: 'GET', redirect: 'follow' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  }

  async function cloudPostState(cfg, bodyObj) {
    if (!cfg) throw new Error('Chưa cấu hình đồng bộ đám mây.');
    if (cfg.provider === 'vercel_api') {
      const url = new URL(cfg.apiUrl || './api/fund', window.location.href);
      const res = await fetch(url.toString(), {
        method: 'POST',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyObj)
      });
      const json = await res.json().catch(() => null);
      if (json && typeof json === 'object') return json;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      throw new Error('Phản hồi máy chủ không hợp lệ.');
    }
    if (cfg.provider !== 'gas') throw new Error('Chưa cấu hình Google Apps Script.');
    const res = await fetch(cfg.gasUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(bodyObj)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  }

  function mergeTombstones(a = {}, b = {}) {
    const out = { ...a };
    Object.keys(b).forEach(k => {
      out[k] = Math.max(Number(out[k]) || 0, Number(b[k]) || 0);
    });
    return out;
  }

  function mergeItemsById(localItems, remoteItems, deletedMap) {
    const map = new Map();
    remoteItems.forEach(item => map.set(item.id, item));
    localItems.forEach(item => {
      const prev = map.get(item.id);
      if (!prev || (Number(item.updatedAt) || 0) >= (Number(prev.updatedAt) || 0)) {
        map.set(item.id, item);
      }
    });
    const merged = [];
    map.forEach((item, id) => {
      const delTs = Number(deletedMap[id]) || 0;
      if (delTs > (Number(item.updatedAt) || 0)) return;
      merged.push(item);
    });
    return merged;
  }

  function mergeFundData(localRaw, remoteRaw, serverVersion) {
    const local = normalizeData(localRaw);
    const remote = normalizeData(remoteRaw);
    const deletedTxIds = mergeTombstones(local.deletedTxIds, remote.deletedTxIds);
    const deletedPlanIds = mergeTombstones(local.deletedPlanIds, remote.deletedPlanIds);

    return {
      fundName: local.fundName || remote.fundName || 'Quỹ khối bảo hành Bravo',
      sourceSpreadsheetId: SOURCE_SHEET_ID,
      sourceSpreadsheetName: 'Tiền quỹ phòng',
      version: Number(serverVersion) || Math.max(local.version, remote.version),
      updatedAt: new Date().toISOString(),
      deletedTxIds,
      deletedPlanIds,
      transactions: mergeItemsById(local.transactions, remote.transactions, deletedTxIds),
      plans: mergeItemsById(local.plans, remote.plans, deletedPlanIds)
    };
  }

  let syncDebounceTimer = null;
  let syncInFlight = false;
  let queuedPushAfterFlight = false;

  function triggerSyncDebounced() {
    if (!getActiveCloudConfig() || !canEdit()) return;
    clearTimeout(syncDebounceTimer);
    syncDebounceTimer = setTimeout(() => {
      pushToCloud({ silent: true });
    }, 150);
  }

  async function pushToCloud({ silent = true, force = false } = {}) {
    const cfg = getActiveCloudConfig();
    if (!cfg || !canEdit()) return false;
    if (syncInFlight) {
      queuedPushAfterFlight = true;
      return false;
    }
    if (!navigator.onLine) {
      syncRuntime.status = 'offline';
      updateSyncStatusBar();
      return false;
    }

    syncInFlight = true;
    syncRuntime.status = 'syncing';
    syncRuntime.lastError = '';
    updateSyncStatusBar();

    const pushedSeq = localChangeSeq;
    try {
      const auth = { adminUser: adminSession.username, adminPassHash: adminSession.passHash };
      let payloadData = JSON.parse(JSON.stringify(appData));
      let res = await cloudPostState(cfg, {
        action: 'write',
        ...auth,
        readSecret: cfg.secret || '',
        baseVersion: Number(payloadData.version) || 0,
        force: Boolean(force),
        data: payloadData
      });
      if (!res || res.ok === false) {
        if (res && res.conflict && res.data) {
          const merged = mergeFundData(appData, res.data, res.version);
          appData = merged;
          payloadData = JSON.parse(JSON.stringify(merged));
          res = await cloudPostState(cfg, {
            action: 'write',
            ...auth,
            readSecret: cfg.secret || '',
            baseVersion: res.version,
            force: false,
            data: payloadData
          });
          if (!res || !res.ok) throw new Error((res && res.message) || 'Xung đột dữ liệu khi đồng bộ.');
        } else {
          throw new Error((res && (res.message || res.error)) || `Không thể lưu lên ${getCloudProviderLabel(cfg)}.`);
        }
      }

      const nextVer = Number(res.version) || Math.max((appData.version || 0) + 1, 2);
      appData.version = nextVer;

      if (localChangeSeq === pushedSeq) {
        appData.updatedAt = res.updatedAt || appData.updatedAt || new Date().toISOString();
        syncRuntime.pending = false;
        syncRuntime.status = 'synced';
        syncRuntime.lastSyncAt = new Date().toISOString();
        lsSetJson(LS_PENDING_KEY, false);
        lsSetJson(LS_LOCAL_DIRTY_KEY, false);
        idbSet('pendingSync', false);
        lsSetJson(LS_LAST_SYNC_KEY, syncRuntime.lastSyncAt);
        idbSet('lastSyncAt', syncRuntime.lastSyncAt);
        persistDataLocally(appData, { markUpdated: false, scheduleCloud: false, broadcast: true });
        renderApp();
        if (!silent) showToast(`Đã đồng bộ dữ liệu lên ${getCloudProviderLabel(cfg)}.`, 'success');
      } else {
        // Another local edit occurred while this push was in flight; persist new baseVersion and queue follow-up push
        queuedPushAfterFlight = true;
        persistDataLocally(appData, { markUpdated: false, scheduleCloud: false, broadcast: true });
      }
      return true;
    } catch (err) {
      syncRuntime.status = 'error';
      syncRuntime.lastError = err.message || 'Lỗi kết nối';
      updateSyncStatusBar();
      if (!silent) showToast(`Đồng bộ thất bại: ${syncRuntime.lastError}`, 'error');
      return false;
    } finally {
      syncInFlight = false;
      if (queuedPushAfterFlight) {
        queuedPushAfterFlight = false;
        setTimeout(() => { pushToCloud({ silent: true }); }, 20);
      }
    }
  }

  async function pullFromCloud({ silent = true } = {}) {
    const cfg = getActiveCloudConfig();
    if (!cfg || syncInFlight) return false;
    if (!navigator.onLine) {
      syncRuntime.status = 'offline';
      updateSyncStatusBar();
      return false;
    }
    const hasLocalDirty = Boolean(lsGetJson(LS_LOCAL_DIRTY_KEY));
    if ((syncRuntime.pending || hasLocalDirty) && canEdit()) {
      return await pushToCloud({ silent });
    }

    syncInFlight = true;
    syncRuntime.status = 'syncing';
    syncRuntime.lastError = '';
    updateSyncStatusBar();

    try {
      const res = await cloudFetchState(cfg);
      if (!res || res.ok === false) {
        throw new Error((res && (res.message || res.error)) || `Không thể đọc dữ liệu từ ${getCloudProviderLabel(cfg)}.`);
      }
      if (cfg.provider === 'vercel_api' && res.configured === false) {
        serverCloudStatus = { checked: true, configured: false, provider: 'none' };
        builtInCloudConfig = null;
        syncInFlight = false;
        syncRuntime.status = 'local';
        updateSyncStatusBar();
        if (!silent) showToast('Máy chủ Vercel chưa gắn cơ sở dữ liệu đám mây.', 'warning');
        return false;
      }
      if (cfg.provider === 'vercel_api' && res.provider) {
        cfg.serverProvider = res.provider;
        serverCloudStatus = { checked: true, configured: true, provider: res.provider };
      }
      if (res.empty || !res.data) {
        syncInFlight = false;
        if (canEdit() && appData.transactions.length > 0) {
          return await pushToCloud({ silent, force: true });
        }
        syncRuntime.status = 'synced';
        updateSyncStatusBar();
        return true;
      }

      const remoteVer = Number(res.version) || 1;
      const remoteData = normalizeData({ ...res.data, version: remoteVer, updatedAt: res.updatedAt || res.data.updatedAt });
      const remoteSig = computeDataSignature(remoteData);
      const localSig = computeDataSignature(appData);
      const hasNewerLocalThanV1 =
        remoteVer <= 1 &&
        appData.transactions.length > 0 &&
        localSig !== remoteSig &&
        (Date.parse(appData.updatedAt || '') || 0) > (Date.parse(remoteData.updatedAt || '') || 0);

      if ((syncRuntime.pending || hasLocalDirty || hasNewerLocalThanV1) && !canEdit()) {
        if (remoteVer <= 1) {
          // Keep local pending Admin edits from this browser until pushed on /admin
        } else {
          appData = mergeFundData(appData, remoteData, remoteVer);
          persistDataLocally(appData, { markUpdated: false, scheduleCloud: false, broadcast: true });
          renderApp();
        }
      } else if (remoteSig !== localSig || remoteVer !== (appData.version || 0) || (res.updatedAt && res.updatedAt !== appData.updatedAt) || !silent) {
        appData = remoteData;
        persistDataLocally(appData, { markUpdated: false, scheduleCloud: false, broadcast: true });
        renderApp();
      }
      syncRuntime.status = 'synced';
      syncRuntime.lastSyncAt = new Date().toISOString();
      lsSetJson(LS_LAST_SYNC_KEY, syncRuntime.lastSyncAt);
      idbSet('lastSyncAt', syncRuntime.lastSyncAt);
      updateSyncStatusBar();
      if (!silent) showToast(`Đã tải dữ liệu mới nhất từ ${getCloudProviderLabel(cfg)}.`, 'success');
      return true;
    } catch (err) {
      syncRuntime.status = 'error';
      syncRuntime.lastError = err.message || 'Lỗi kết nối';
      updateSyncStatusBar();
      if (!silent) showToast(`Tải dữ liệu thất bại: ${syncRuntime.lastError}`, 'error');
      return false;
    } finally {
      syncInFlight = false;
    }
  }

  async function probeBuiltInCloudApi({ silent = true } = {}) {
    if (syncConfig) return false;
    if (!window.location || !/^https?:$/.test(window.location.protocol)) return false;
    if (window.location.hostname.endsWith('.github.io')) return false;
    try {
      const cfg = { provider: 'vercel_api', apiUrl: './api/fund', serverProvider: '' };
      const res = await cloudFetchState(cfg);
      if (!res || !res.ok || !res.configured) {
        serverCloudStatus = { checked: true, configured: false, provider: 'none' };
        builtInCloudConfig = null;
        return false;
      }
      cfg.serverProvider = res.provider || 'cloud';
      serverCloudStatus = { checked: true, configured: true, provider: cfg.serverProvider };
      builtInCloudConfig = cfg;

      if (res.data) {
        const remoteVer = Number(res.version) || 1;
        const remoteData = normalizeData({ ...res.data, version: remoteVer, updatedAt: res.updatedAt || res.data.updatedAt });
        const remoteSig = computeDataSignature(remoteData);
        const localSig = computeDataSignature(appData);
        const hasLocalDirty = Boolean(lsGetJson(LS_LOCAL_DIRTY_KEY) || syncRuntime.pending);
        const hasNewerLocalThanV1 =
          remoteVer <= 1 &&
          appData.transactions.length > 0 &&
          localSig !== remoteSig &&
          (Date.parse(appData.updatedAt || '') || 0) > (Date.parse(remoteData.updatedAt || '') || 0);

        if (canEdit() && (hasLocalDirty || (remoteVer === 1 && appData.transactions.length > 0 && localSig !== remoteSig))) {
          const merged = mergeFundData(appData, remoteData, remoteVer);
          if (computeDataSignature(merged) !== remoteSig) {
            appData = merged;
            syncRuntime.pending = true;
            lsSetJson(LS_PENDING_KEY, true);
            persistDataLocally(appData, { markUpdated: false, scheduleCloud: false, broadcast: true });
            renderApp();
            await pushToCloud({ silent: true });
            return true;
          }
        }

        if (!((hasLocalDirty || hasNewerLocalThanV1) && !canEdit() && remoteVer <= 1)) {
          if (remoteSig !== localSig || remoteVer !== (appData.version || 0) || !syncRuntime.lastSyncAt) {
            appData = remoteData;
            lsSetJson(LS_LOCAL_DIRTY_KEY, false);
            syncRuntime.pending = false;
            lsSetJson(LS_PENDING_KEY, false);
            persistDataLocally(appData, { markUpdated: false, scheduleCloud: false, broadcast: true });
          }
        }
      }

      syncRuntime.status = 'synced';
      syncRuntime.lastSyncAt = new Date().toISOString();
      lsSetJson(LS_LAST_SYNC_KEY, syncRuntime.lastSyncAt);
      idbSet('lastSyncAt', syncRuntime.lastSyncAt);
      syncRuntime.loadingInitial = false;
      renderApp();
      if (!silent) showToast(`Đã đồng bộ từ ${getCloudProviderLabel(cfg)}.`, 'success');
      return true;
    } catch (err) {
      return false;
    }
  }

  // Direct Public CSV Import from Google Sheet (1-way)
  function parseCsvRows(csvText) {
    const rows = [];
    let row = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < csvText.length; i++) {
      const ch = csvText[i];
      if (inQuotes) {
        if (ch === '"') {
          if (csvText[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          cur += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cur);
        cur = '';
      } else if (ch === '\r') {
        // skip
      } else if (ch === '\n') {
        row.push(cur);
        rows.push(row);
        row = [];
        cur = '';
      } else {
        cur += ch;
      }
    }
    if (cur.length > 0 || row.length > 0) {
      row.push(cur);
      rows.push(row);
    }
    return rows;
  }

  function parseVndClient(s) {
    if (!s) return 0;
    const cleaned = String(s).replace(/[^\d-]/g, '');
    return cleaned ? Number(cleaned) : 0;
  }

  function normalizeSheetDateClient(rawDate, sheetName) {
    const trimmed = String(rawDate || '').trim();
    const parts = trimmed.split(/[\/\.\-]/);
    if (parts.length !== 3) return { iso: getTodayISO(), noteSuffix: '' };
    const day = Number(parts[0]);
    const month = Number(parts[1]);
    let year = Number(parts[2]);
    if (parts[2].length === 2) year += 2000;
    let noteSuffix = '';
    if (sheetName.includes('2026') && year === 2022) {
      noteSuffix = `Ngày gốc trên sheet: ${trimmed}`;
      year = 2026;
    }
    return {
      iso: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      noteSuffix
    };
  }

  function classifyIncomeClient(title, note) {
    const text = `${title} ${note}`.toLowerCase();
    if (/chuyển sang/.test(text)) return 'Số dư kỳ trước chuyển sang';
    if (/tự quản/.test(text)) return 'Thu quỹ tự quản';
    if (/doanh số/.test(text)) return 'Thu quỹ doanh số';
    if (/thưởng/.test(text)) return 'Thưởng tập thể / Khối BH';
    if (/biếu|cty|công ty/.test(text)) return 'Công ty hỗ trợ / Khách hàng biếu';
    return 'Thu khác';
  }

  function classifyExpenseClient(title, note) {
    const text = `${title} ${note}`.toLowerCase();
    if (/du lịch|phan thiết|làng nổi|lagi|đồi cát/.test(text)) return 'Du lịch / Team building';
    if (/(\btc\b|\bovt\b|\btcns\b|tăng ca)/.test(text)) return 'Hỗ trợ tăng ca (TC/OVT)';
    if (/văn nghệ/.test(text)) return 'Hỗ trợ Team văn nghệ';
    if (/phúng|viếng|thai sản|nghỉ sinh|em bé|thăm|hậu phẫu|nằm viện|đám cưới/.test(text)) return 'Thăm hỏi / Thai sản / Hiếu hỉ';
    if (/sinh nhật|bánh gato/.test(text)) return 'Sinh nhật / Quà tặng / Sự kiện';
    if (/thuế|tncn/.test(text)) return 'Thuế / Chi khác';
    if (/ăn|uống|ốc|yoyo|ba gác|the gang|the street|karaoke|taproom|craft beer|trà sữa|bánh|gà nướng|bắp xào|gỏi cuốn|cuốn tây sơn|xôi chiên|bánh giò|chuối chiên/.test(text)) return 'Liên hoan / Ăn uống';
    return 'Thuế / Chi khác';
  }

  async function importDirectlyFromPublicSheet(sheetId, tabNames) {
    const transactions = [];
    let order = 0;

    for (let sIdx = 0; sIdx < tabNames.length; sIdx++) {
      const sheetName = tabNames[sIdx];
      const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetId)}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Không đọc được tab "${sheetName}" (HTTP ${res.status}).`);
      const text = await res.text();
      if (text.trim().startsWith('<')) {
        throw new Error('Google Sheet đang ở chế độ riêng tư. Hãy bật chia sẻ "Bất kỳ ai có đường liên kết đều có thể xem" hoặc dùng Google Apps Script.');
      }
      const rows = parseCsvRows(text);
      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        const rawDate = r[0] || '';
        const thu = parseVndClient(r[1]);
        const chi = parseVndClient(r[2]);
        const du = parseVndClient(r[3]);
        const title = String(r[4] || '').trim();
        const origNote = String(r[5] || '').trim();
        if (!rawDate && !thu && !chi && !title) continue;

        if (i === 1 && thu === 0 && chi === 0 && du > 0) {
          if (sIdx === 0 || sheetName.includes('2024')) {
            order++;
            const dInfo = normalizeSheetDateClient(rawDate, sheetName);
            transactions.push({
              id: `gs-${sheetName.replace(/\D/g, '') || sIdx}-open`,
              type: 'income',
              date: dInfo.iso,
              category: 'Số dư kỳ trước chuyển sang',
              title: title || 'Số dư kỳ trước chuyển sang',
              amount: du,
              person: '',
              method: 'bank',
              note: origNote,
              linkedPlanId: null,
              sheetOrder: order,
              sourceSheet: sheetName,
              updatedAt: Date.now()
            });
          }
          continue;
        }

        const dInfo = normalizeSheetDateClient(rawDate, sheetName);
        const note = [origNote, dInfo.noteSuffix].filter(Boolean).join(' · ');

        if (thu > 0) {
          order++;
          transactions.push({
            id: `gs-${sheetName.replace(/\D/g, '') || sIdx}-r${i + 1}${chi > 0 ? '-in' : ''}`,
            type: 'income',
            date: dInfo.iso,
            category: classifyIncomeClient(title, note),
            title,
            amount: thu,
            person: '',
            method: 'bank',
            note,
            linkedPlanId: null,
            sheetOrder: order,
            sourceSheet: sheetName,
            updatedAt: Date.now()
          });
        }
        if (chi > 0) {
          order++;
          transactions.push({
            id: `gs-${sheetName.replace(/\D/g, '') || sIdx}-r${i + 1}${thu > 0 ? '-out' : ''}`,
            type: 'expense',
            date: dInfo.iso,
            category: classifyExpenseClient(title, note),
            title,
            amount: chi,
            person: '',
            method: 'bank',
            note,
            linkedPlanId: null,
            sheetOrder: order,
            sourceSheet: sheetName,
            updatedAt: Date.now()
          });
        }
      }
    }

    if (transactions.length === 0) {
      throw new Error('Không tìm thấy dòng giao dịch hợp lệ nào trong các tab đã chọn.');
    }

    appData.transactions = transactions;
    appData.sourceSpreadsheetId = sheetId;
    appData.deletedTxIds = {};
    persistDataLocally(appData);
    renderApp();
    return transactions.length;
  }

  // Financial Calculations & Running Balance
  function sortChronological(list) {
    return [...list].sort((a, b) =>
      a.date.localeCompare(b.date) ||
      ((Number(a.sheetOrder) || 0) - (Number(b.sheetOrder) || 0)) ||
      ((Number(a.updatedAt) || 0) - (Number(b.updatedAt) || 0)) ||
      a.id.localeCompare(b.id)
    );
  }

  function sortReverseChronological(list) {
    return [...list].sort((a, b) =>
      b.date.localeCompare(a.date) ||
      ((Number(b.sheetOrder) || 0) - (Number(a.sheetOrder) || 0)) ||
      ((Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0)) ||
      b.id.localeCompare(a.id)
    );
  }

  function computeRunningBalances(txList = appData.transactions) {
    const map = new Map();
    let bal = 0;
    for (const tx of sortChronological(txList)) {
      bal += tx.type === 'income' ? (Number(tx.amount) || 0) : -(Number(tx.amount) || 0);
      map.set(tx.id, bal);
    }
    return map;
  }

  function getPlanActualAmount(planId, txList = appData.transactions) {
    if (!planId) return 0;
    return txList.reduce((sum, tx) => {
      if (tx.type === 'expense' && tx.linkedPlanId === planId) {
        return sum + (Number(tx.amount) || 0);
      }
      return sum;
    }, 0);
  }

  function getPlanById(planId) {
    return appData.plans.find(p => p.id === planId) || null;
  }

  function getFinancialSummary() {
    let totalIncome = 0;
    let totalExpense = 0;
    let incomeCount = 0;
    let expenseCount = 0;

    const years = [...new Set(appData.transactions.map(t => getYearKey(t.date)).filter(Boolean))].sort();
    const latestYear = years.length ? years[years.length - 1] : getTodayISO().slice(0, 4);
    let latestYearIncome = 0;
    let latestYearExpense = 0;

    for (const tx of appData.transactions) {
      const amt = Number(tx.amount) || 0;
      const y = getYearKey(tx.date);
      if (tx.type === 'income') {
        totalIncome += amt;
        incomeCount++;
        if (y === latestYear) latestYearIncome += amt;
      } else {
        totalExpense += amt;
        expenseCount++;
        if (y === latestYear) latestYearExpense += amt;
      }
    }

    const currentBalance = totalIncome - totalExpense;

    let activeRemainingPlanned = 0;
    let totalNonCancelledPlanned = 0;
    let totalLinkedActualOnNonCancelled = 0;
    let activePlanCount = 0;

    for (const plan of appData.plans) {
      const actual = getPlanActualAmount(plan.id);
      const planned = Number(plan.plannedAmount) || 0;
      if (plan.status !== 'cancelled') {
        totalNonCancelledPlanned += planned;
        totalLinkedActualOnNonCancelled += actual;
      }
      if (ACTIVE_PLAN_STATUSES.includes(plan.status)) {
        activePlanCount++;
        activeRemainingPlanned += Math.max(0, planned - actual);
      }
    }

    return {
      latestYear,
      totalIncome,
      totalExpense,
      incomeCount,
      expenseCount,
      latestYearIncome,
      latestYearExpense,
      currentBalance,
      activeRemainingPlanned,
      totalNonCancelledPlanned,
      totalLinkedActualOnNonCancelled,
      activePlanCount,
      projectedBalance: currentBalance - activeRemainingPlanned
    };
  }

  // Toast & Modal Systems
  function showToast(message, type = 'success') {
    const root = document.getElementById('toast-root');
    if (!root) return;

    const badgeMap = { success: 'badge-success', error: 'badge-error', warning: 'badge-warning', info: 'badge-primary' };
    const iconMap = {
      success: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
      error: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>',
      warning: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
      info: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>'
    };

    const el = document.createElement('div');
    el.className = 'toast-item';
    el.innerHTML = `
      <span class="badge ${badgeMap[type] || badgeMap.info}" style="width:26px;height:26px;padding:0;justify-content:center;">
        ${iconMap[type] || iconMap.info}
      </span>
      <span style="flex:1;min-width:0;">${escapeHtml(message)}</span>
    `;
    root.appendChild(el);

    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 3400);
  }

  function openModal(html, sizeClass = '') {
    const root = document.getElementById('modal-root');
    const panel = document.getElementById('modal-panel');
    panel.className = `modal-panel ${sizeClass}`.trim();
    panel.innerHTML = html;
    root.classList.add('open');
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    const panel = document.getElementById('modal-panel');
    root.classList.remove('open');
    panel.innerHTML = '';
  }

  function openConfirmModal({ title, message, confirmLabel = 'Xác nhận', danger = true, onConfirm }) {
    openModal(`
      <div class="card-pad stack-md">
        <div class="flex-between">
          <h2 class="section-title">${escapeHtml(title)}</h2>
          <button type="button" data-close-modal class="btn btn-ghost btn-icon" aria-label="Đóng">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <p class="text-sm text-muted">${escapeHtml(message)}</p>
        <div class="flex-row" style="justify-content:flex-end;padding-top:6px;">
          <button type="button" data-close-modal class="btn btn-secondary">Hủy</button>
          <button type="button" id="confirm-modal-ok" class="btn ${danger ? 'badge-error' : 'btn-primary'}">${escapeHtml(confirmLabel)}</button>
        </div>
      </div>
    `, 'narrow');

    document.querySelectorAll('[data-close-modal]').forEach(btn => btn.addEventListener('click', closeModal));
    document.getElementById('confirm-modal-ok').addEventListener('click', () => {
      closeModal();
      if (typeof onConfirm === 'function') onConfirm();
    });
  }

  // Transaction Modal (Admin only)
  function openTransactionModal(options = {}) {
    if (!canEdit()) return;
    const existing = options.txId ? appData.transactions.find(t => t.id === options.txId) : null;
    const prefillPlan = options.prefillPlanId ? getPlanById(options.prefillPlanId) : null;

    let currentType = existing ? existing.type : (prefillPlan ? 'expense' : (options.defaultType || 'expense'));
    const initialTitle = existing ? existing.title : (prefillPlan ? `Chi: ${prefillPlan.title}` : '');
    const initialCategory = existing ? existing.category : (prefillPlan ? prefillPlan.category : (currentType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]));
    const initialDate = existing ? existing.date : getTodayISO();
    const initialAmount = existing ? existing.amount : (prefillPlan ? Math.max(0, prefillPlan.plannedAmount - getPlanActualAmount(prefillPlan.id)) : 0);
    const initialPerson = existing ? existing.person : (prefillPlan ? prefillPlan.owner : '');
    const initialMethod = existing ? existing.method : 'bank';
    const initialNote = existing ? existing.note : '';
    const initialLinkedPlanId = existing ? (existing.linkedPlanId || '') : (prefillPlan ? prefillPlan.id : '');

    const eligiblePlans = appData.plans.filter(p => p.status !== 'cancelled' || (existing && existing.linkedPlanId === p.id));

    openModal(`
      <form id="tx-form" class="card-pad stack-sm" novalidate>
        <div class="flex-between" style="padding-bottom:10px;border-bottom:1px solid var(--border);">
          <h2 class="section-title">${existing ? 'Chỉnh sửa giao dịch' : (prefillPlan ? 'Ghi nhận thực chi cho dự chi' : 'Ghi nhận Thu / Chi mới')}</h2>
          <button type="button" data-close-modal class="btn btn-ghost btn-icon" aria-label="Đóng">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>

        <div class="segmented">
          <button type="button" data-tx-type="income" class="segmented-btn ${currentType === 'income' ? 'badge-success font-semibold' : ''}">+ Khoản Thu</button>
          <button type="button" data-tx-type="expense" class="segmented-btn ${currentType === 'expense' ? 'badge-error font-semibold' : ''}">− Khoản Chi</button>
        </div>

        <div class="form-grid-2">
          <div class="stack-xs">
            <label for="tx-date" class="text-xs font-medium text-muted">Ngày giao dịch <span class="text-error">*</span></label>
            <input id="tx-date" type="date" value="${escapeHtml(initialDate)}" class="field-control tabular-nums" required />
          </div>
          <div class="stack-xs">
            <label for="tx-category" class="text-xs font-medium text-muted">Danh mục <span class="text-error">*</span></label>
            <select id="tx-category" class="field-control"></select>
          </div>
        </div>

        <div class="form-grid-2">
          <div class="stack-xs">
            <label for="tx-title" class="text-xs font-medium text-muted">Nội dung giao dịch <span class="text-error">*</span></label>
            <input id="tx-title" type="text" value="${escapeHtml(initialTitle)}" placeholder="VD: Thu quỹ tự quản, Liên hoan khối..." class="field-control" required />
            <p id="tx-title-err" class="hidden text-xs text-error"></p>
          </div>
          <div class="stack-xs">
            <div class="flex-between">
              <label for="tx-amount" class="text-xs font-medium text-muted">Số tiền (VNĐ) <span class="text-error">*</span></label>
              <span id="tx-amount-preview" class="text-xs font-medium text-primary tabular-nums">${initialAmount ? formatCurrency(initialAmount) : '0 ₫'}</span>
            </div>
            <input id="tx-amount" type="text" inputmode="numeric" autocomplete="off" value="${escapeHtml(formatAmountInput(initialAmount))}" placeholder="VD: 500.000 hoặc 1.500.000" class="field-control tabular-nums" required />
            <p id="tx-amount-err" class="hidden text-xs text-error"></p>
          </div>
        </div>

        <div class="flex-wrap-row">
          <span class="text-xs text-muted">Cộng nhanh:</span>
          <button type="button" data-quick-amt="100000" class="btn btn-secondary btn-sm tabular-nums">+100k</button>
          <button type="button" data-quick-amt="200000" class="btn btn-secondary btn-sm tabular-nums">+200k</button>
          <button type="button" data-quick-amt="500000" class="btn btn-secondary btn-sm tabular-nums">+500k</button>
          <button type="button" data-quick-amt="1000000" class="btn btn-secondary btn-sm tabular-nums">+1tr</button>
          <button type="button" id="tx-amount-clear" class="btn btn-ghost btn-sm">Đặt lại</button>
        </div>

        <div class="form-grid-2">
          <div class="stack-xs">
            <label for="tx-person" class="text-xs font-medium text-muted" id="tx-person-label">${currentType === 'income' ? 'Người / Nguồn nộp' : 'Người thực hiện chi'}</label>
            <input id="tx-person" type="text" value="${escapeHtml(initialPerson)}" placeholder="VD: Tiendtt" class="field-control" />
          </div>
          <div class="stack-xs">
            <label for="tx-method" class="text-xs font-medium text-muted">Hình thức thanh toán</label>
            <select id="tx-method" class="field-control">
              <option value="bank" ${initialMethod === 'bank' ? 'selected' : ''}>Chuyển khoản</option>
              <option value="cash" ${initialMethod === 'cash' ? 'selected' : ''}>Tiền mặt</option>
            </select>
          </div>
        </div>

        <div id="tx-plan-link-wrap" class="${currentType === 'expense' ? '' : 'hidden'} surface-subtle stack-xs" style="padding:10px;">
          <label for="tx-linked-plan" class="text-xs font-medium text-muted">Liên kết Kế hoạch Dự chi (tùy chọn)</label>
          <select id="tx-linked-plan" class="field-control">
            <option value="">— Không liên kết kế hoạch dự chi —</option>
            ${eligiblePlans.map(p => {
              const rem = Math.max(0, p.plannedAmount - getPlanActualAmount(p.id));
              return `<option value="${escapeHtml(p.id)}" ${initialLinkedPlanId === p.id ? 'selected' : ''}>${escapeHtml(p.title)} (Còn: ${formatCurrency(rem)})</option>`;
            }).join('')}
          </select>
          <label id="tx-mark-plan-complete-wrap" class="${initialLinkedPlanId ? 'flex-row' : 'hidden'} text-xs" style="cursor:pointer;">
            <input id="tx-mark-plan-complete" type="checkbox" ${prefillPlan ? 'checked' : ''} />
            <span>Đánh dấu kế hoạch dự chi là "Đã chi" sau khi lưu</span>
          </label>
        </div>

        <div class="stack-xs">
          <label for="tx-note" class="text-xs font-medium text-muted">Ghi chú</label>
          <textarea id="tx-note" rows="2" placeholder="Ghi chú chi tiết, hóa đơn, địa điểm..." class="field-control">${escapeHtml(initialNote)}</textarea>
        </div>

        <div class="flex-row" style="justify-content:flex-end;padding-top:10px;border-top:1px solid var(--border);">
          <button type="button" data-close-modal class="btn btn-secondary">Hủy</button>
          <button type="submit" class="btn btn-primary">${existing ? 'Cập nhật giao dịch' : 'Lưu giao dịch'}</button>
        </div>
      </form>
    `);

    const form = document.getElementById('tx-form');
    const categorySelect = document.getElementById('tx-category');
    const amountInput = document.getElementById('tx-amount');
    const amountPreview = document.getElementById('tx-amount-preview');
    const amountErr = document.getElementById('tx-amount-err');
    const personLabel = document.getElementById('tx-person-label');
    const planWrap = document.getElementById('tx-plan-link-wrap');
    const linkedPlanSelect = document.getElementById('tx-linked-plan');
    const markCompleteWrap = document.getElementById('tx-mark-plan-complete-wrap');

    function populateCategories(selectedCat) {
      const base = currentType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
      const list = selectedCat && !base.includes(selectedCat) ? [selectedCat, ...base] : base;
      categorySelect.innerHTML = list.map(c => `<option value="${escapeHtml(c)}" ${c === selectedCat ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('');
    }
    populateCategories(initialCategory);

    document.querySelectorAll('[data-close-modal]').forEach(btn => btn.addEventListener('click', closeModal));

    form.querySelectorAll('[data-tx-type]').forEach(btn => {
      btn.addEventListener('click', () => {
        currentType = btn.getAttribute('data-tx-type');
        form.querySelectorAll('[data-tx-type]').forEach(b => {
          const t = b.getAttribute('data-tx-type');
          b.className = `segmented-btn ${t === currentType ? (t === 'income' ? 'badge-success font-semibold' : 'badge-error font-semibold') : ''}`;
        });
        populateCategories(currentType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
        personLabel.textContent = currentType === 'income' ? 'Người / Nguồn nộp' : 'Người thực hiện chi';
        planWrap.classList.toggle('hidden', currentType !== 'expense');
      });
    });

    attachCurrencyInputBehavior(amountInput, amountPreview, amountErr);

    form.querySelectorAll('[data-quick-amt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const cur = parseAmountInput(amountInput.value);
        const next = cur + parseAmountInput(btn.getAttribute('data-quick-amt'));
        amountInput.value = formatAmountInput(next);
        amountPreview.textContent = formatCurrency(next);
        amountErr.classList.add('hidden');
      });
    });

    const clearAmtBtn = document.getElementById('tx-amount-clear');
    if (clearAmtBtn) {
      clearAmtBtn.addEventListener('click', () => {
        amountInput.value = '';
        amountPreview.textContent = '0 ₫';
        amountInput.focus();
      });
    }

    linkedPlanSelect.addEventListener('change', () => {
      markCompleteWrap.className = linkedPlanSelect.value ? 'flex-row text-xs' : 'hidden';
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('tx-title').value.trim();
      const amount = parseAmountInput(amountInput.value);
      const dateVal = document.getElementById('tx-date').value;
      const date = isValidDateStr(dateVal) ? dateVal : getTodayISO();
      const titleErr = document.getElementById('tx-title-err');

      let valid = true;
      if (!title) {
        titleErr.textContent = 'Vui lòng nhập nội dung giao dịch.';
        titleErr.classList.remove('hidden');
        valid = false;
      } else {
        titleErr.classList.add('hidden');
      }
      if (amount <= 0) {
        amountErr.textContent = 'Số tiền phải lớn hơn 0 ₫.';
        amountErr.classList.remove('hidden');
        valid = false;
      } else {
        amountErr.classList.add('hidden');
      }
      if (!valid) return;

      const nowMs = Date.now();
      const maxOrder = appData.transactions.reduce((mx, t) => Math.max(mx, Number(t.sheetOrder) || 0), 0);
      const linkedPlanId = currentType === 'expense' && linkedPlanSelect.value ? linkedPlanSelect.value : null;
      const txObj = {
        id: existing ? existing.id : generateId('tx'),
        type: currentType,
        date,
        category: categorySelect.value,
        title,
        amount,
        person: document.getElementById('tx-person').value.trim(),
        method: document.getElementById('tx-method').value === 'cash' ? 'cash' : 'bank',
        note: document.getElementById('tx-note').value.trim(),
        linkedPlanId,
        sheetOrder: existing ? existing.sheetOrder : (maxOrder + 1),
        sourceSheet: existing ? existing.sourceSheet : `Năm ${date.slice(0, 4)}`,
        updatedAt: nowMs
      };

      if (existing) {
        const idx = appData.transactions.findIndex(t => t.id === existing.id);
        if (idx !== -1) appData.transactions[idx] = txObj;
      } else {
        appData.transactions.push(txObj);
      }

      const markComplete = document.getElementById('tx-mark-plan-complete');
      if (linkedPlanId && markComplete && markComplete.checked) {
        const targetPlan = getPlanById(linkedPlanId);
        if (targetPlan && targetPlan.status !== 'cancelled') {
          targetPlan.status = 'completed';
          targetPlan.updatedAt = nowMs;
        }
      }

      persistDataLocally(appData);
      closeModal();
      renderApp();
      const afterStats = getFinancialSummary();
      const signedAmt = `${currentType === 'income' ? '+' : '−'}${formatCurrency(amount)}`;
      showToast(
        existing
          ? `Đã cập nhật giao dịch (${signedAmt}) · Số dư mới: ${formatCurrency(afterStats.currentBalance)}`
          : `Đã ghi nhận khoản ${currentType === 'income' ? 'thu' : 'chi'} ${signedAmt} · Số dư mới: ${formatCurrency(afterStats.currentBalance)}`,
        'success'
      );
    });
  }

  // Plan Modal (Admin only)
  function openPlanModal(planId = null) {
    if (!canEdit()) return;
    const existing = planId ? getPlanById(planId) : null;

    openModal(`
      <form id="plan-form" class="card-pad stack-sm" novalidate>
        <div class="flex-between" style="padding-bottom:10px;border-bottom:1px solid var(--border);">
          <h2 class="section-title">${existing ? 'Chỉnh sửa kế hoạch dự chi' : 'Thêm kế hoạch dự chi mới'}</h2>
          <button type="button" data-close-modal class="btn btn-ghost btn-icon" aria-label="Đóng">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>

        <div class="stack-xs">
          <label for="plan-title" class="text-xs font-medium text-muted">Tên hạng mục dự chi <span class="text-error">*</span></label>
          <input id="plan-title" type="text" value="${escapeHtml(existing ? existing.title : '')}" placeholder="VD: Quà Tết, Team building, Sinh nhật..." class="field-control" required />
          <p id="plan-title-err" class="hidden text-xs text-error"></p>
        </div>

        <div class="form-grid-2">
          <div class="stack-xs">
            <label for="plan-category" class="text-xs font-medium text-muted">Danh mục chi</label>
            <select id="plan-category" class="field-control">
              ${EXPENSE_CATEGORIES.map(c => `<option value="${escapeHtml(c)}" ${existing && existing.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
            </select>
          </div>
          <div class="stack-xs">
            <label for="plan-date" class="text-xs font-medium text-muted">Ngày dự kiến chi</label>
            <input id="plan-date" type="date" value="${escapeHtml(existing ? existing.targetDate : getTodayISO())}" class="field-control tabular-nums" required />
          </div>
        </div>

        <div class="stack-xs">
          <div class="flex-between">
            <label for="plan-amount" class="text-xs font-medium text-muted">Ngân sách dự kiến (VNĐ) <span class="text-error">*</span></label>
            <span id="plan-amount-preview" class="text-xs font-medium text-primary tabular-nums">${existing ? formatCurrency(existing.plannedAmount) : '0 ₫'}</span>
          </div>
          <input id="plan-amount" type="text" inputmode="numeric" autocomplete="off" value="${escapeHtml(existing ? formatAmountInput(existing.plannedAmount) : '')}" placeholder="VD: 2.000.000" class="field-control tabular-nums" required />
          <div class="flex-wrap-row">
            <button type="button" data-plan-quick="500000" class="btn btn-secondary btn-sm tabular-nums">+500k</button>
            <button type="button" data-plan-quick="1000000" class="btn btn-secondary btn-sm tabular-nums">+1tr</button>
            <button type="button" data-plan-quick="2000000" class="btn btn-secondary btn-sm tabular-nums">+2tr</button>
            <button type="button" data-plan-quick="5000000" class="btn btn-secondary btn-sm tabular-nums">+5tr</button>
            <button type="button" id="plan-amount-clear" class="btn btn-ghost btn-sm">Đặt lại</button>
          </div>
          <p id="plan-amount-err" class="hidden text-xs text-error"></p>
        </div>

        <div class="form-grid-2">
          <div class="stack-xs">
            <label for="plan-priority" class="text-xs font-medium text-muted">Mức độ ưu tiên</label>
            <select id="plan-priority" class="field-control">
              <option value="high" ${existing && existing.priority === 'high' ? 'selected' : ''}>Cao</option>
              <option value="medium" ${!existing || existing.priority === 'medium' ? 'selected' : ''}>Trung bình</option>
              <option value="low" ${existing && existing.priority === 'low' ? 'selected' : ''}>Thấp</option>
            </select>
          </div>
          <div class="stack-xs">
            <label for="plan-status" class="text-xs font-medium text-muted">Trạng thái</label>
            <select id="plan-status" class="field-control">
              ${Object.entries(PLAN_STATUS_META).map(([key, meta]) =>
                `<option value="${key}" ${existing ? (existing.status === key ? 'selected' : '') : (key === 'planned' ? 'selected' : '')}>${escapeHtml(meta.label)}</option>`
              ).join('')}
            </select>
          </div>
        </div>

        <div class="stack-xs">
          <label for="plan-owner" class="text-xs font-medium text-muted">Người phụ trách</label>
          <input id="plan-owner" type="text" value="${escapeHtml(existing ? existing.owner : '')}" placeholder="VD: Tiendtt" class="field-control" />
        </div>

        <div class="stack-xs">
          <label for="plan-note" class="text-xs font-medium text-muted">Ghi chú kế hoạch</label>
          <textarea id="plan-note" rows="2" placeholder="Mục đích, số lượng người tham gia, lưu ý chi..." class="field-control">${escapeHtml(existing ? existing.note : '')}</textarea>
        </div>

        <div class="flex-row" style="justify-content:flex-end;padding-top:10px;border-top:1px solid var(--border);">
          <button type="button" data-close-modal class="btn btn-secondary">Hủy</button>
          <button type="submit" class="btn btn-primary">${existing ? 'Cập nhật kế hoạch' : 'Lưu kế hoạch'}</button>
        </div>
      </form>
    `);

    document.querySelectorAll('[data-close-modal]').forEach(btn => btn.addEventListener('click', closeModal));

    const form = document.getElementById('plan-form');
    const amountInput = document.getElementById('plan-amount');
    const amountPreview = document.getElementById('plan-amount-preview');
    const amountErr = document.getElementById('plan-amount-err');

    attachCurrencyInputBehavior(amountInput, amountPreview, amountErr);

    form.querySelectorAll('[data-plan-quick]').forEach(btn => {
      btn.addEventListener('click', () => {
        const cur = parseAmountInput(amountInput.value);
        const next = cur + parseAmountInput(btn.getAttribute('data-plan-quick'));
        amountInput.value = formatAmountInput(next);
        amountPreview.textContent = formatCurrency(next);
        amountErr.classList.add('hidden');
      });
    });

    const clearPlanAmtBtn = document.getElementById('plan-amount-clear');
    if (clearPlanAmtBtn) {
      clearPlanAmtBtn.addEventListener('click', () => {
        amountInput.value = '';
        amountPreview.textContent = '0 ₫';
        amountInput.focus();
      });
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('plan-title').value.trim();
      const plannedAmount = parseAmountInput(amountInput.value);
      const titleErr = document.getElementById('plan-title-err');

      let valid = true;
      if (!title) {
        titleErr.textContent = 'Vui lòng nhập tên hạng mục dự chi.';
        titleErr.classList.remove('hidden');
        valid = false;
      } else {
        titleErr.classList.add('hidden');
      }
      if (plannedAmount <= 0) {
        amountErr.textContent = 'Ngân sách dự kiến phải lớn hơn 0 ₫.';
        amountErr.classList.remove('hidden');
        valid = false;
      } else {
        amountErr.classList.add('hidden');
      }
      if (!valid) return;

      const planDateVal = document.getElementById('plan-date').value;
      const planObj = {
        id: existing ? existing.id : generateId('plan'),
        title,
        category: document.getElementById('plan-category').value,
        targetDate: isValidDateStr(planDateVal) ? planDateVal : getTodayISO(),
        plannedAmount,
        priority: document.getElementById('plan-priority').value,
        status: document.getElementById('plan-status').value,
        owner: document.getElementById('plan-owner').value.trim() || 'Ban phụ trách quỹ',
        note: document.getElementById('plan-note').value.trim(),
        updatedAt: Date.now()
      };

      if (existing) {
        const idx = appData.plans.findIndex(p => p.id === existing.id);
        if (idx !== -1) appData.plans[idx] = planObj;
      } else {
        appData.plans.unshift(planObj);
      }

      persistDataLocally(appData);
      closeModal();
      renderApp();
      showToast(existing ? 'Đã cập nhật kế hoạch dự chi.' : 'Đã thêm kế hoạch dự chi mới.', 'success');
    });
  }

  function deleteTransaction(txId) {
    if (!canEdit()) return;
    const tx = appData.transactions.find(t => t.id === txId);
    if (!tx) return;
    openConfirmModal({
      title: 'Xóa giao dịch',
      message: `Bạn chắc chắn muốn xóa giao dịch "${tx.title}" (${formatCurrency(tx.amount)})? Số dư quỹ và tiến độ dự chi liên kết (nếu có) sẽ tự động cập nhật.`,
      confirmLabel: 'Xóa giao dịch',
      danger: true,
      onConfirm: () => {
        appData.transactions = appData.transactions.filter(t => t.id !== txId);
        appData.deletedTxIds[txId] = Date.now();
        persistDataLocally(appData);
        renderApp();
        const afterStats = getFinancialSummary();
        showToast(`Đã xóa "${tx.title}" · Số dư hiện tại: ${formatCurrency(afterStats.currentBalance)}`, 'info');
      }
    });
  }

  function deletePlan(planId) {
    if (!canEdit()) return;
    const plan = getPlanById(planId);
    if (!plan) return;
    openConfirmModal({
      title: 'Xóa kế hoạch dự chi',
      message: `Bạn chắc chắn muốn xóa kế hoạch "${plan.title}"? Các giao dịch đã ghi nhận trước đó vẫn được giữ lại trong Sổ Thu Chi (chỉ bỏ liên kết).`,
      confirmLabel: 'Xóa kế hoạch',
      danger: true,
      onConfirm: () => {
        const nowMs = Date.now();
        appData.plans = appData.plans.filter(p => p.id !== planId);
        appData.deletedPlanIds[planId] = nowMs;
        appData.transactions = appData.transactions.map(tx =>
          tx.linkedPlanId === planId ? { ...tx, linkedPlanId: null, updatedAt: nowMs } : tx
        );
        persistDataLocally(appData);
        renderApp();
        showToast('Đã xóa kế hoạch dự chi.', 'info');
      }
    });
  }

  // SVG Chart Builders
  function buildGroupedMonthlySvg(monthsData, seriesConfig, options = {}) {
    if (!monthsData.length) {
      return '<div class="text-sm text-muted" style="padding:36px 0;text-align:center;">Chưa có dữ liệu trong khoảng thời gian này.</div>';
    }

    const height = 270;
    const padTop = 22;
    const padBottom = 38;
    const padLeft = 62;
    const padRight = 18;
    const groupWidth = Math.max(76, Math.floor((600 - padLeft - padRight) / monthsData.length));
    const width = Math.max(540, padLeft + padRight + groupWidth * monthsData.length);
    const plotHeight = height - padTop - padBottom;

    let maxVal = 0;
    monthsData.forEach(m => {
      seriesConfig.forEach(s => {
        if ((m[s.key] || 0) > maxVal) maxVal = m[s.key] || 0;
      });
    });

    const niceMax = maxVal <= 0 ? 1000000 : Math.ceil((maxVal * 1.15) / 500000) * 500000;
    const ticks = 4;

    let gridSvg = '';
    for (let i = 0; i <= ticks; i++) {
      const ratio = i / ticks;
      const y = padTop + plotHeight * (1 - ratio);
      gridSvg += `
        <line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" stroke="var(--border)" stroke-dasharray="${i === 0 ? 'none' : '3 3'}" stroke-width="1" />
        <text x="${padLeft - 8}" y="${y + 4}" text-anchor="end" fill="var(--muted-foreground)" font-size="12" class="tabular-nums">${escapeHtml(formatShortCurrency(niceMax * ratio))}</text>
      `;
    }

    const numSeries = seriesConfig.length;
    const barWidth = numSeries === 3 ? 15 : 20;
    const barGap = 5;
    const totalBarsWidth = numSeries * barWidth + (numSeries - 1) * barGap;

    let barsSvg = '';
    monthsData.forEach((m, idx) => {
      const groupCenter = padLeft + idx * groupWidth + groupWidth / 2;
      const startX = groupCenter - totalBarsWidth / 2;
      const isActive = options.activeMonth === m.month;

      barsSvg += `
        <g class="chart-month-group" style="cursor:pointer;" data-month="${escapeHtml(m.month)}">
          <rect x="${padLeft + idx * groupWidth + 3}" y="${padTop}" width="${groupWidth - 6}" height="${plotHeight}" rx="6" fill="${isActive ? 'var(--accent)' : 'transparent'}" opacity="${isActive ? '0.85' : '0'}" />
      `;

      seriesConfig.forEach((s, sIdx) => {
        const val = m[s.key] || 0;
        const barH = niceMax > 0 ? Math.max(val > 0 ? 4 : 0, (val / niceMax) * plotHeight) : 0;
        const x = startX + sIdx * (barWidth + barGap);
        const y = padTop + plotHeight - barH;
        barsSvg += `
          <rect x="${x}" y="${y}" width="${barWidth}" height="${barH}" rx="4" fill="${s.color}" opacity="${isActive || !options.activeMonth ? '0.95' : '0.72'}">
            <title>${escapeHtml(formatMonthFull(m.month))} — ${escapeHtml(s.label)}: ${escapeHtml(formatCurrency(val))}</title>
          </rect>
        `;
      });

      barsSvg += `
          <text x="${groupCenter}" y="${height - 14}" text-anchor="middle" fill="${isActive ? 'var(--foreground)' : 'var(--muted-foreground)'}" font-weight="${isActive ? '600' : '400'}" font-size="12" class="tabular-nums">${escapeHtml(formatMonthLabel(m.month))}</text>
        </g>
      `;
    });

    return `
      <div class="table-wrap">
        <svg viewBox="0 0 ${width} ${height}" style="width:100%;min-width:520px;height:auto;user-select:none;" role="img" aria-label="${escapeHtml(options.ariaLabel || 'Biểu đồ thu chi theo tháng')}">
          ${gridSvg}
          ${barsSvg}
        </svg>
      </div>
    `;
  }

  function buildDonutChartSvg(items, centerLabel, totalAmount, selectedCat) {
    if (!items.length || totalAmount <= 0) {
      return '<div class="text-sm text-muted" style="padding:36px 0;text-align:center;">Chưa có dữ liệu phân bổ danh mục trong kỳ này.</div>';
    }

    const size = 220;
    const cx = 110;
    const cy = 110;
    const radius = 76;
    const strokeWidth = 26;
    const circumference = 2 * Math.PI * radius;

    let offset = 0;
    const segments = items.map((item, idx) => {
      const pct = item.amount / totalAmount;
      const dash = pct * circumference;
      const color = CHART_COLORS[idx % CHART_COLORS.length];
      const isSelected = selectedCat === item.category;
      const seg = `
        <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${color}"
          stroke-width="${isSelected ? strokeWidth + 4 : strokeWidth}"
          stroke-dasharray="${dash} ${circumference}"
          stroke-dashoffset="${-offset}"
          transform="rotate(-90 ${cx} ${cy})"
          opacity="${!selectedCat || isSelected ? '1' : '0.45'}"
          style="cursor:pointer;"
          data-cat="${escapeHtml(item.category)}">
          <title>${escapeHtml(item.category)}: ${escapeHtml(formatCurrency(item.amount))} (${(pct * 100).toFixed(1)}%)</title>
        </circle>
      `;
      offset += dash;
      return { ...item, pct, color, seg };
    });

    const focused = selectedCat ? segments.find(s => s.category === selectedCat) : null;
    const centerTitle = focused ? focused.category : centerLabel;
    const centerValue = focused ? formatShortCurrency(focused.amount) : formatShortCurrency(totalAmount);
    const centerSub = focused ? `${(focused.pct * 100).toFixed(1)}%` : `${items.length} danh mục`;

    return `
      <div class="donut-layout">
        <div style="flex-shrink:0;">
          <svg viewBox="0 0 ${size} ${size}" style="width:196px;height:196px;user-select:none;" role="img" aria-label="Biểu đồ cơ cấu danh mục">
            <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="var(--border)" stroke-width="${strokeWidth}" opacity="0.45" />
            ${segments.map(s => s.seg).join('')}
            <text x="${cx}" y="${cy - 12}" text-anchor="middle" fill="var(--muted-foreground)" font-size="12">${escapeHtml(centerTitle.length > 16 ? centerTitle.slice(0, 15) + '…' : centerTitle)}</text>
            <text x="${cx}" y="${cy + 10}" text-anchor="middle" fill="var(--foreground)" font-size="16" font-weight="700" class="tabular-nums">${escapeHtml(centerValue)}</text>
            <text x="${cx}" y="${cy + 28}" text-anchor="middle" fill="var(--muted-foreground)" font-size="12" class="tabular-nums">${escapeHtml(centerSub)}</text>
          </svg>
        </div>
        <div class="stack-xs" style="flex:1 1 auto;width:100%;min-width:0;">
          ${segments.map(s => {
            const active = selectedCat === s.category;
            return `
              <button type="button" data-donut-legend="${escapeHtml(s.category)}" class="legend-btn ${active ? 'active' : ''}">
                <div class="flex-row" style="min-width:0;">
                  <span style="width:12px;height:12px;border-radius:999px;flex-shrink:0;background-color:${s.color};"></span>
                  <span class="text-sm truncate">${escapeHtml(s.category)}</span>
                </div>
                <div class="tabular-nums" style="flex-shrink:0;text-align:right;">
                  <span class="text-sm font-semibold">${escapeHtml(formatCurrency(s.amount))}</span>
                  <span class="text-xs text-muted" style="margin-left:6px;">${(s.pct * 100).toFixed(1)}%</span>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  // Tab 1: Overview
  function renderOverviewTab() {
    const stats = getFinancialSummary();

    const monthMap = new Map();
    for (const tx of appData.transactions) {
      const mk = getMonthKey(tx.date);
      if (!mk) continue;
      if (!monthMap.has(mk)) monthMap.set(mk, { month: mk, income: 0, expense: 0 });
      const entry = monthMap.get(mk);
      if (tx.type === 'income') entry.income += tx.amount;
      else entry.expense += tx.amount;
    }
    const sortedMonths = Array.from(monthMap.values()).sort((a, b) => a.month.localeCompare(b.month));
    const last6Months = sortedMonths.slice(-6);
    const activeOverviewData = (uiState.hoveredOverviewMonth && last6Months.find(m => m.month === uiState.hoveredOverviewMonth))
      || last6Months[last6Months.length - 1];

    const upcomingPlans = appData.plans
      .filter(p => ACTIVE_PLAN_STATUSES.includes(p.status))
      .sort((a, b) => a.targetDate.localeCompare(b.targetDate))
      .slice(0, 4);

    const recentTxs = sortReverseChronological(appData.transactions).slice(0, 6);

    const coverageRatio = stats.currentBalance > 0
      ? Math.min(100, Math.round((stats.activeRemainingPlanned / stats.currentBalance) * 100))
      : (stats.activeRemainingPlanned > 0 ? 100 : 0);
    const commitmentPct = stats.activeRemainingPlanned <= 0
      ? 0
      : (stats.currentBalance > 0 ? Math.round((stats.activeRemainingPlanned / stats.currentBalance) * 100) : 100);
    const isHealthy = stats.projectedBalance >= 0;

    return `
      <section class="kpi-grid" aria-label="Chỉ số tổng quan quỹ">
        <div class="surface-card card-pad stack-xs">
          <div class="flex-between">
            <span class="kpi-label kpi-label-balance">Số dư quỹ hiện tại</span>
            <span class="badge ${stats.currentBalance >= 0 ? 'badge-success' : 'badge-error'}">
              ${stats.currentBalance >= 0 ? 'Đang dương' : 'Âm quỹ'}
            </span>
          </div>
          <div class="kpi-value tabular-nums ${stats.currentBalance >= 0 ? '' : 'text-error'}">${formatCurrency(stats.currentBalance)}</div>
          <p class="text-xs text-muted">Tổng hợp từ ${appData.transactions.length} bản ghi thực tế</p>
        </div>

        <div class="surface-card card-pad stack-xs">
          <div class="flex-between">
            <span class="kpi-label kpi-label-income">Tổng thu lũy kế</span>
            <span class="badge badge-success tabular-nums">${stats.incomeCount} khoản thu</span>
          </div>
          <div class="kpi-value tabular-nums text-success">+${formatCurrency(stats.totalIncome)}</div>
          <p class="text-xs text-muted tabular-nums">Năm ${escapeHtml(stats.latestYear)}: +${formatCurrency(stats.latestYearIncome)}</p>
        </div>

        <div class="surface-card card-pad stack-xs">
          <div class="flex-between">
            <span class="kpi-label kpi-label-expense">Tổng chi lũy kế</span>
            <span class="badge badge-error tabular-nums">${stats.expenseCount} khoản chi</span>
          </div>
          <div class="kpi-value tabular-nums text-error">−${formatCurrency(stats.totalExpense)}</div>
          <p class="text-xs text-muted tabular-nums">Năm ${escapeHtml(stats.latestYear)}: −${formatCurrency(stats.latestYearExpense)}</p>
        </div>

        <div class="surface-card card-pad stack-xs">
          <div class="flex-between">
            <span class="kpi-label kpi-label-planned">Dự chi còn lại</span>
            <span class="badge badge-warning tabular-nums">${stats.activePlanCount} khoản mở</span>
          </div>
          <div class="kpi-value tabular-nums text-warning">${formatCurrency(stats.activeRemainingPlanned)}</div>
          <p class="text-xs tabular-nums font-medium ${isHealthy ? 'text-success' : 'text-error'}">
            Dự kiến sau chi: ${formatCurrency(stats.projectedBalance)}
          </p>
        </div>
      </section>

      <section class="surface-card card-pad stack-xs">
        <div class="flex-between">
          <div class="flex-wrap-row">
            <span class="badge ${isHealthy ? 'badge-success' : 'badge-error'}">
              ${isHealthy ? 'Sức khỏe quỹ an toàn' : 'Cảnh báo thiếu hụt'}
            </span>
            <p class="text-sm">
              ${stats.activePlanCount === 0
                ? `Hiện chưa có khoản dự chi nào đang mở. Số dư khả dụng thực tế của quỹ là <strong class="tabular-nums">${formatCurrency(stats.currentBalance)}</strong>.`
                : (isHealthy
                  ? `Quỹ hiện có đủ chi trả toàn bộ ${stats.activePlanCount} khoản dự chi đang mở, dự kiến còn dư <strong class="tabular-nums">${formatCurrency(stats.projectedBalance)}</strong>.`
                  : `Dự chi đang vượt số dư hiện tại <strong class="tabular-nums text-error">${formatCurrency(Math.abs(stats.projectedBalance))}</strong> — cần bổ sung quỹ hoặc điều chỉnh kế hoạch.`
                )
              }
            </p>
          </div>
          <span class="text-xs text-muted tabular-nums">
            Tỷ lệ cam kết chi: <strong>${commitmentPct}%</strong>
          </span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${coverageRatio}%;background-color:${isHealthy ? (coverageRatio > 85 ? 'var(--warning)' : 'var(--success)') : 'var(--error)'};"></div>
        </div>
      </section>

      <section class="overview-grid">
        <div class="surface-card card-pad stack-sm" style="min-width:0;">
          <div class="flex-between">
            <div>
              <h2 class="section-title section-title-accent section-title-blue">Biến động Thu &amp; Chi 6 tháng phát sinh gần nhất</h2>
              <p class="text-xs text-muted">Chạm vào từng tháng để xem chi tiết số liệu</p>
            </div>
            <div class="flex-row text-xs">
              <span class="flex-row"><span style="width:10px;height:10px;border-radius:3px;background:var(--success);"></span>Thu</span>
              <span class="flex-row"><span style="width:10px;height:10px;border-radius:3px;background:var(--error);"></span>Chi</span>
            </div>
          </div>

          ${activeOverviewData ? `
            <div class="surface-subtle flex-between text-xs" style="padding:8px 12px;">
              <span class="font-semibold">${escapeHtml(formatMonthFull(activeOverviewData.month))}</span>
              <div class="flex-wrap-row tabular-nums">
                <span class="text-success">Thu: +${formatCurrency(activeOverviewData.income)}</span>
                <span class="text-error">Chi: −${formatCurrency(activeOverviewData.expense)}</span>
                <span class="font-medium ${activeOverviewData.income - activeOverviewData.expense >= 0 ? '' : 'text-error'}">
                  Ròng: ${activeOverviewData.income - activeOverviewData.expense >= 0 ? '+' : ''}${formatCurrency(activeOverviewData.income - activeOverviewData.expense)}
                </span>
              </div>
            </div>
          ` : ''}

          <div id="overview-chart-wrap">
            ${buildGroupedMonthlySvg(last6Months, [
              { key: 'income', label: 'Thu', color: 'var(--success)' },
              { key: 'expense', label: 'Chi', color: 'var(--error)' }
            ], { activeMonth: activeOverviewData ? activeOverviewData.month : null, ariaLabel: 'Biểu đồ thu chi 6 tháng gần nhất' })}
          </div>
        </div>

        <div class="surface-card card-pad stack-sm" style="min-width:0;">
          <div class="flex-between">
            <h2 class="section-title section-title-accent section-title-amber">Dự chi sắp tới</h2>
            <button type="button" data-goto-tab="plans" class="btn btn-ghost btn-sm text-primary">Xem tất cả →</button>
          </div>
          ${upcomingPlans.length === 0 ? `
            <div class="surface-subtle stack-xs" style="padding:28px 16px;text-align:center;align-items:center;">
              <p class="text-sm text-muted">Chưa có kế hoạch dự chi nào được tạo.</p>
              ${canEdit() ? `<button type="button" id="overview-empty-add-plan" class="btn btn-primary btn-sm">+ Lên kế hoạch dự chi</button>` : ''}
            </div>
          ` : `
            <div class="stack-xs">
              ${upcomingPlans.map(plan => {
                const actual = getPlanActualAmount(plan.id);
                const remaining = Math.max(0, plan.plannedAmount - actual);
                const pct = plan.plannedAmount > 0 ? Math.min(100, Math.round((actual / plan.plannedAmount) * 100)) : 0;
                const statusMeta = PLAN_STATUS_META[plan.status] || PLAN_STATUS_META.planned;
                return `
                  <div class="surface-subtle stack-xs" style="padding:11px 12px;">
                    <div class="flex-between" style="align-items:flex-start;">
                      <div style="min-width:0;flex:1 1 auto;">
                        <div class="text-sm font-medium truncate">${escapeHtml(plan.title)}</div>
                        <div class="text-xs text-muted tabular-nums">Hạn: ${formatDate(plan.targetDate)} · ${escapeHtml(plan.owner)}</div>
                      </div>
                      <span class="badge ${statusMeta.badgeClass}">${escapeHtml(statusMeta.label)}</span>
                    </div>
                    <div class="flex-between text-xs tabular-nums">
                      <span class="text-muted">Đã chi ${formatCurrency(actual)} / ${formatCurrency(plan.plannedAmount)}</span>
                      <span class="font-semibold text-warning">Còn ${formatCurrency(remaining)}</span>
                    </div>
                    <div class="flex-row">
                      <div class="progress-track progress-track-sm" style="flex:1;">
                        <div class="progress-fill" style="width:${pct}%;background-color:${actual > plan.plannedAmount ? 'var(--error)' : 'var(--primary)'};"></div>
                      </div>
                      ${canEdit() ? `<button type="button" data-record-plan="${escapeHtml(plan.id)}" class="btn btn-secondary btn-sm">Ghi chi</button>` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      </section>

      <section class="surface-card card-pad stack-sm">
        <div class="flex-between">
          <div>
            <h2 class="section-title section-title-accent section-title-emerald">Giao dịch gần đây</h2>
            <p class="text-xs text-muted">6 khoản thu chi mới nhất của quỹ</p>
          </div>
          <button type="button" data-goto-tab="transactions" class="btn btn-ghost btn-sm text-primary">Xem toàn bộ sổ thu chi →</button>
        </div>
        ${recentTxs.length === 0 ? `
          <div class="text-sm text-muted" style="padding:28px 0;text-align:center;">Chưa có giao dịch nào.</div>
        ` : `
          <div class="divide-list">
            ${recentTxs.map(tx => {
              const linkedPlan = tx.linkedPlanId ? getPlanById(tx.linkedPlanId) : null;
              return `
                <div class="flex-between" style="padding:10px 0;">
                  <div class="flex-row" style="min-width:0;flex:1 1 auto;">
                    <span class="badge ${tx.type === 'income' ? 'badge-success' : 'badge-error'}" style="width:32px;height:32px;border-radius:8px;padding:0;justify-content:center;font-weight:700;">
                      ${tx.type === 'income' ? '+' : '−'}
                    </span>
                    <div style="min-width:0;flex:1 1 auto;">
                      <div class="text-sm font-medium truncate">${escapeHtml(tx.title)}</div>
                      <div class="flex-wrap-row text-xs text-muted">
                        <span class="tabular-nums">${formatDate(tx.date)}</span>
                        <span>·</span>
                        <span>${escapeHtml(tx.category)}</span>
                        ${tx.note ? `<span>·</span><span class="truncate" style="max-width:340px;">${escapeHtml(tx.note)}</span>` : ''}
                        ${linkedPlan ? `<span class="badge badge-primary">Dự chi: ${escapeHtml(linkedPlan.title)}</span>` : ''}
                      </div>
                    </div>
                  </div>
                  <div class="flex-row" style="flex-shrink:0;">
                    <span class="text-sm font-semibold tabular-nums ${tx.type === 'income' ? 'text-success' : 'text-error'}">
                      ${tx.type === 'income' ? '+' : '−'}${formatCurrency(tx.amount)}
                    </span>
                    ${canEdit() ? `
                      <button type="button" data-edit-tx="${escapeHtml(tx.id)}" class="btn btn-ghost btn-icon" title="Sửa giao dịch" aria-label="Sửa giao dịch">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>
                      </button>
                    ` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </section>
    `;
  }

  // Tab 2: Sổ Thu Chi
  function getFilteredTransactions() {
    const f = uiState.txFilters;
    const kw = f.search.trim().toLowerCase();
    return sortReverseChronological(
      appData.transactions.filter(tx => {
        if (f.year !== 'all' && getYearKey(tx.date) !== f.year) return false;
        if (f.type !== 'all' && tx.type !== f.type) return false;
        if (f.category !== 'all' && tx.category !== f.category) return false;
        if (f.month !== 'all' && getMonthKey(tx.date) !== f.month) return false;
        if (f.method !== 'all' && tx.method !== f.method) return false;
        if (kw) {
          const hay = `${tx.title} ${tx.person} ${tx.category} ${tx.note}`.toLowerCase();
          if (!hay.includes(kw)) return false;
        }
        return true;
      })
    );
  }

  function renderTransactionsResultsHtml() {
    const list = getFilteredTransactions();
    const balanceMap = computeRunningBalances(appData.transactions);

    let sumIn = 0;
    let sumOut = 0;
    list.forEach(t => {
      if (t.type === 'income') sumIn += t.amount;
      else sumOut += t.amount;
    });
    const net = sumIn - sumOut;

    const summaryHtml = `
      <div class="summary-strip">
        <div class="surface-subtle" style="padding:10px 14px;">
          <div class="text-xs text-muted">Kết quả lọc</div>
          <div class="text-sm font-semibold tabular-nums" style="margin-top:2px;font-size:15px;">${list.length} giao dịch</div>
        </div>
        <div class="surface-subtle" style="padding:10px 14px;">
          <div class="text-xs text-muted">Tổng Thu (lọc)</div>
          <div class="text-sm font-semibold tabular-nums text-success" style="margin-top:2px;font-size:15px;">+${formatCurrency(sumIn)}</div>
        </div>
        <div class="surface-subtle" style="padding:10px 14px;">
          <div class="text-xs text-muted">Tổng Chi (lọc)</div>
          <div class="text-sm font-semibold tabular-nums text-error" style="margin-top:2px;font-size:15px;">−${formatCurrency(sumOut)}</div>
        </div>
        <div class="surface-subtle" style="padding:10px 14px;">
          <div class="text-xs text-muted">Chênh lệch Thu – Chi</div>
          <div class="text-sm font-semibold tabular-nums ${net >= 0 ? '' : 'text-error'}" style="margin-top:2px;font-size:15px;">${net >= 0 ? '+' : ''}${formatCurrency(net)}</div>
        </div>
      </div>
    `;

    if (!list.length) {
      return summaryHtml + `
        <div class="surface-card stack-sm" style="padding:40px 16px;text-align:center;align-items:center;">
          <p class="text-sm text-muted">Không tìm thấy giao dịch nào khớp với bộ lọc hiện tại.</p>
          <button type="button" id="empty-reset-tx-filter" class="btn btn-secondary btn-sm">Đặt lại bộ lọc</button>
        </div>
      `;
    }

    const editMode = canEdit();

    const desktopTable = `
      <div class="desktop-only-block surface-card table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Ngày</th>
              <th>Nội dung &amp; Ghi chú</th>
              <th>Danh mục</th>
              <th style="text-align:right;">Thu</th>
              <th style="text-align:right;">Chi</th>
              <th style="text-align:right;">Dư sau GD</th>
              ${editMode ? '<th style="text-align:right;">Thao tác</th>' : ''}
            </tr>
          </thead>
          <tbody>
            ${list.map(tx => {
              const linkedPlan = tx.linkedPlanId ? getPlanById(tx.linkedPlanId) : null;
              const balAfter = balanceMap.get(tx.id);
              return `
                <tr>
                  <td class="tabular-nums text-xs" style="white-space:nowrap;">${formatDate(tx.date)}</td>
                  <td style="min-width:240px;">
                    <div class="font-medium">${escapeHtml(tx.title)}</div>
                    ${tx.note ? `<div class="text-xs text-muted" style="margin-top:2px;">${escapeHtml(tx.note)}</div>` : ''}
                    ${tx.person ? `<div class="text-xs text-muted" style="margin-top:2px;">Phụ trách: ${escapeHtml(tx.person)}</div>` : ''}
                    ${linkedPlan ? `<span class="badge badge-primary" style="margin-top:4px;">Dự chi: ${escapeHtml(linkedPlan.title)}</span>` : ''}
                  </td>
                  <td style="white-space:nowrap;"><span class="badge ${tx.type === 'income' ? 'badge-success' : 'badge-muted'}">${escapeHtml(tx.category)}</span></td>
                  <td class="tabular-nums font-semibold text-success" style="text-align:right;white-space:nowrap;">
                    ${tx.type === 'income' ? `+${formatCurrency(tx.amount)}` : '—'}
                  </td>
                  <td class="tabular-nums font-semibold text-error" style="text-align:right;white-space:nowrap;">
                    ${tx.type === 'expense' ? `−${formatCurrency(tx.amount)}` : '—'}
                  </td>
                  <td class="tabular-nums font-medium" style="text-align:right;white-space:nowrap;">
                    ${balAfter !== undefined ? formatCurrency(balAfter) : '—'}
                  </td>
                  ${editMode ? `
                    <td style="text-align:right;white-space:nowrap;">
                      <div class="flex-row" style="justify-content:flex-end;gap:4px;">
                        <button type="button" data-edit-tx="${escapeHtml(tx.id)}" class="btn btn-ghost btn-icon" title="Sửa" aria-label="Sửa giao dịch">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>
                        </button>
                        <button type="button" data-delete-tx="${escapeHtml(tx.id)}" class="btn btn-ghost btn-icon text-error" title="Xóa" aria-label="Xóa giao dịch">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        </button>
                      </div>
                    </td>
                  ` : ''}
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    const mobileCards = `
      <div class="mobile-only-block stack-xs">
        ${list.map(tx => {
          const linkedPlan = tx.linkedPlanId ? getPlanById(tx.linkedPlanId) : null;
          const balAfter = balanceMap.get(tx.id);
          return `
            <div class="surface-card stack-xs" style="padding:14px;">
              <div class="flex-between" style="align-items:flex-start;">
                <div style="min-width:0;flex:1 1 auto;">
                  <div class="text-sm font-medium">${escapeHtml(tx.title)}</div>
                  <div class="text-xs text-muted tabular-nums">${formatDate(tx.date)}${tx.person ? ` · ${escapeHtml(tx.person)}` : ''}</div>
                </div>
                <div style="text-align:right;flex-shrink:0;">
                  <div class="text-sm font-bold tabular-nums ${tx.type === 'income' ? 'text-success' : 'text-error'}">
                    ${tx.type === 'income' ? '+' : '−'}${formatCurrency(tx.amount)}
                  </div>
                  <div class="text-xs text-muted tabular-nums">Dư: ${balAfter !== undefined ? formatCurrency(balAfter) : '—'}</div>
                </div>
              </div>
              ${tx.note ? `<p class="text-xs text-muted">${escapeHtml(tx.note)}</p>` : ''}
              <div class="flex-between" style="padding-top:6px;border-top:1px solid var(--border);">
                <div class="flex-wrap-row">
                  <span class="badge ${tx.type === 'income' ? 'badge-success' : 'badge-muted'}">${escapeHtml(tx.category)}</span>
                  ${linkedPlan ? `<span class="badge badge-primary">${escapeHtml(linkedPlan.title)}</span>` : ''}
                </div>
                ${editMode ? `
                  <div class="flex-row">
                    <button type="button" data-edit-tx="${escapeHtml(tx.id)}" class="btn btn-secondary btn-sm">Sửa</button>
                    <button type="button" data-delete-tx="${escapeHtml(tx.id)}" class="btn btn-sm badge-error">Xóa</button>
                  </div>
                ` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    return summaryHtml + desktopTable + mobileCards;
  }

  function renderTransactionsTab() {
    const f = uiState.txFilters;
    const allYears = [...new Set(appData.transactions.map(t => getYearKey(t.date)).filter(Boolean))].sort().reverse();
    const allCategories = [...new Set([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES, ...appData.transactions.map(t => t.category)])].filter(Boolean);
    const allMonths = [...new Set(appData.transactions.map(t => getMonthKey(t.date)).filter(Boolean))].sort().reverse();
    const activeFilterCount = [f.year !== 'all', f.type !== 'all', f.category !== 'all', f.month !== 'all', f.method !== 'all'].filter(Boolean).length;

    return `
      <section class="surface-card card-pad stack-sm">
        <div class="filter-top">
          <div class="flex-row" style="flex:1 1 auto;min-width:0;">
            <div class="search-wrap">
              <input id="tx-search" type="search" value="${escapeHtml(f.search)}" placeholder="Tìm nội dung, danh mục, ghi chú..." class="field-control search-input" />
              <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
            </div>
            <button type="button" id="tx-toggle-filters" class="btn btn-secondary mobile-only">
              <span>Bộ lọc</span>
              ${activeFilterCount > 0 ? `<span class="badge badge-primary tabular-nums">${activeFilterCount}</span>` : ''}
            </button>
          </div>
          <div class="flex-row">
            <button type="button" id="tx-reset-filters" class="btn btn-ghost btn-sm ${activeFilterCount > 0 || f.search ? '' : 'hidden'}">Xóa lọc</button>
            ${canEdit() ? `
              <button type="button" id="tx-tab-add-btn" class="btn btn-primary">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>
                <span>Thêm giao dịch</span>
              </button>
            ` : ''}
          </div>
        </div>

        <div id="tx-filter-dropdowns" class="filter-grid-5 ${f.mobileExpanded ? 'open' : ''}">
          <select id="tx-filter-year" class="field-control" aria-label="Lọc theo năm">
            <option value="all" ${f.year === 'all' ? 'selected' : ''}>Tất cả các năm</option>
            ${allYears.map(y => `<option value="${escapeHtml(y)}" ${f.year === y ? 'selected' : ''}>Năm ${escapeHtml(y)}</option>`).join('')}
          </select>

          <select id="tx-filter-type" class="field-control" aria-label="Lọc loại giao dịch">
            <option value="all" ${f.type === 'all' ? 'selected' : ''}>Tất cả loại (Thu &amp; Chi)</option>
            <option value="income" ${f.type === 'income' ? 'selected' : ''}>Chỉ Khoản Thu</option>
            <option value="expense" ${f.type === 'expense' ? 'selected' : ''}>Chỉ Khoản Chi</option>
          </select>

          <select id="tx-filter-category" class="field-control" aria-label="Lọc danh mục">
            <option value="all" ${f.category === 'all' ? 'selected' : ''}>Tất cả danh mục</option>
            ${allCategories.map(c => `<option value="${escapeHtml(c)}" ${f.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
          </select>

          <select id="tx-filter-month" class="field-control tabular-nums" aria-label="Lọc theo tháng">
            <option value="all" ${f.month === 'all' ? 'selected' : ''}>Tất cả các tháng</option>
            ${allMonths.map(m => `<option value="${escapeHtml(m)}" ${f.month === m ? 'selected' : ''}>${escapeHtml(formatMonthFull(m))}</option>`).join('')}
          </select>

          <select id="tx-filter-method" class="field-control" aria-label="Lọc hình thức">
            <option value="all" ${f.method === 'all' ? 'selected' : ''}>Mọi hình thức</option>
            <option value="bank" ${f.method === 'bank' ? 'selected' : ''}>Chuyển khoản</option>
            <option value="cash" ${f.method === 'cash' ? 'selected' : ''}>Tiền mặt</option>
          </select>
        </div>
      </section>

      <div id="tx-results-container" class="stack-md">
        ${renderTransactionsResultsHtml()}
      </div>
    `;
  }

  // Tab 3: Kế hoạch Dự chi
  function getFilteredPlans() {
    const f = uiState.planFilters;
    const kw = f.search.trim().toLowerCase();
    const order = { in_progress: 0, approved: 1, planned: 2, completed: 3, cancelled: 4 };

    return appData.plans
      .filter(p => {
        if (f.status !== 'all' && p.status !== f.status) return false;
        if (f.priority !== 'all' && p.priority !== f.priority) return false;
        if (kw) {
          const hay = `${p.title} ${p.category} ${p.owner} ${p.note}`.toLowerCase();
          if (!hay.includes(kw)) return false;
        }
        return true;
      })
      .sort((a, b) => (order[a.status] - order[b.status]) || a.targetDate.localeCompare(b.targetDate));
  }

  function renderPlansResultsHtml() {
    const list = getFilteredPlans();
    if (!list.length) {
      const hasAnyPlans = appData.plans.length > 0;
      return `
        <div class="surface-card stack-sm" style="padding:40px 16px;text-align:center;align-items:center;">
          <p class="text-sm text-muted">
            ${hasAnyPlans ? 'Không có kế hoạch dự chi nào khớp với bộ lọc hiện tại.' : 'Hiện chưa có kế hoạch dự chi nào trong sổ quỹ.'}
          </p>
          ${hasAnyPlans
            ? '<button type="button" id="empty-reset-plan-filter" class="btn btn-secondary btn-sm">Đặt lại bộ lọc</button>'
            : (canEdit() ? '<button type="button" id="empty-add-plan-btn" class="btn btn-primary btn-sm">+ Thêm kế hoạch dự chi đầu tiên</button>' : '')
          }
        </div>
      `;
    }

    const editMode = canEdit();

    return `
      <div class="stack-sm">
        ${list.map(plan => {
          const actual = getPlanActualAmount(plan.id);
          const diff = plan.plannedAmount - actual;
          const pct = plan.plannedAmount > 0 ? Math.round((actual / plan.plannedAmount) * 100) : 0;
          const barPct = Math.min(100, pct);
          const statusMeta = PLAN_STATUS_META[plan.status] || PLAN_STATUS_META.planned;
          const prioMeta = PRIORITY_META[plan.priority] || PRIORITY_META.medium;
          const barColor = actual > plan.plannedAmount ? 'var(--error)' : (pct >= 80 ? 'var(--warning)' : 'var(--success)');
          const canRecordExpense = editMode && plan.status !== 'completed' && plan.status !== 'cancelled';

          let varianceBadge = '';
          if (plan.status === 'completed') {
            if (diff > 0) varianceBadge = `<span class="badge badge-success tabular-nums">Tiết kiệm ${formatCurrency(diff)}</span>`;
            else if (diff < 0) varianceBadge = `<span class="badge badge-error tabular-nums">Vượt ${formatCurrency(Math.abs(diff))}</span>`;
            else varianceBadge = '<span class="badge badge-success">Đúng dự toán</span>';
          } else if (plan.status !== 'cancelled') {
            varianceBadge = diff >= 0
              ? `<span class="text-xs text-muted tabular-nums">Còn cần chi: <strong style="color:var(--foreground);">${formatCurrency(diff)}</strong></span>`
              : `<span class="text-xs text-error font-medium tabular-nums">Đã vượt: ${formatCurrency(Math.abs(diff))}</span>`;
          }

          return `
            <article class="surface-card card-pad stack-sm">
              <div class="flex-between" style="align-items:flex-start;">
                <div class="stack-xs" style="min-width:0;flex:1 1 280px;">
                  <div class="flex-wrap-row">
                    <h3 class="section-title">${escapeHtml(plan.title)}</h3>
                    <span class="badge ${statusMeta.badgeClass}">${escapeHtml(statusMeta.label)}</span>
                    <span class="badge ${prioMeta.badgeClass}">${escapeHtml(prioMeta.label)}</span>
                  </div>
                  <div class="flex-wrap-row text-xs text-muted">
                    <span>Danh mục: <strong style="color:var(--foreground);">${escapeHtml(plan.category)}</strong></span>
                    <span class="tabular-nums">Dự kiến: <strong style="color:var(--foreground);">${formatDate(plan.targetDate)}</strong></span>
                    <span>Phụ trách: <strong style="color:var(--foreground);">${escapeHtml(plan.owner)}</strong></span>
                  </div>
                  ${plan.note ? `<p class="text-xs text-muted">${escapeHtml(plan.note)}</p>` : ''}
                </div>

                ${editMode ? `
                  <div class="flex-wrap-row">
                    <select data-quick-plan-status="${escapeHtml(plan.id)}" class="field-control" style="width:auto;padding:5px 9px;font-size:12px;" aria-label="Đổi trạng thái ${escapeHtml(plan.title)}">
                      ${Object.entries(PLAN_STATUS_META).map(([k, m]) => `<option value="${k}" ${plan.status === k ? 'selected' : ''}>${escapeHtml(m.label)}</option>`).join('')}
                    </select>
                    ${canRecordExpense ? `
                      <button type="button" data-record-plan="${escapeHtml(plan.id)}" class="btn btn-primary btn-sm">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>
                        <span>Ghi nhận chi</span>
                      </button>
                    ` : ''}
                    <button type="button" data-edit-plan="${escapeHtml(plan.id)}" class="btn btn-secondary btn-sm">Sửa</button>
                    <button type="button" data-delete-plan="${escapeHtml(plan.id)}" class="btn btn-ghost btn-sm text-error">Xóa</button>
                  </div>
                ` : ''}
              </div>

              <div class="surface-subtle stack-xs" style="padding:12px;">
                <div class="flex-between text-xs tabular-nums">
                  <div class="flex-wrap-row">
                    <span>Dự toán: <strong>${formatCurrency(plan.plannedAmount)}</strong></span>
                    <span>Thực chi liên kết: <strong class="${actual > plan.plannedAmount ? 'text-error' : ''}">${formatCurrency(actual)}</strong> (${pct}%)</span>
                  </div>
                  <div>${varianceBadge}</div>
                </div>
                <div class="progress-track progress-track-sm">
                  <div class="progress-fill" style="width:${barPct}%;background-color:${barColor};"></div>
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderPlansTab() {
    const stats = getFinancialSummary();
    const f = uiState.planFilters;
    const activeFilterCount = [f.status !== 'all', f.priority !== 'all'].filter(Boolean).length;

    return `
      <section class="kpi-grid">
        <div class="surface-card card-pad stack-xs">
          <div class="text-xs text-muted">Tổng dự toán (đang hiệu lực)</div>
          <div class="kpi-value tabular-nums">${formatCurrency(stats.totalNonCancelledPlanned)}</div>
        </div>
        <div class="surface-card card-pad stack-xs">
          <div class="text-xs text-muted">Đã giải ngân thực tế</div>
          <div class="kpi-value tabular-nums text-primary">${formatCurrency(stats.totalLinkedActualOnNonCancelled)}</div>
        </div>
        <div class="surface-card card-pad stack-xs">
          <div class="text-xs text-muted">Còn cần chi (${stats.activePlanCount} kế hoạch)</div>
          <div class="kpi-value tabular-nums text-warning">${formatCurrency(stats.activeRemainingPlanned)}</div>
        </div>
        <div class="surface-card card-pad stack-xs">
          <div class="text-xs text-muted">Số dư quỹ dự kiến sau dự chi</div>
          <div class="kpi-value tabular-nums ${stats.projectedBalance >= 0 ? 'text-success' : 'text-error'}">${formatCurrency(stats.projectedBalance)}</div>
        </div>
      </section>

      <section class="surface-card card-pad stack-sm">
        <div class="filter-top">
          <div class="flex-row" style="flex:1 1 auto;min-width:0;">
            <div class="search-wrap">
              <input id="plan-search" type="search" value="${escapeHtml(f.search)}" placeholder="Tìm kế hoạch, người phụ trách, ghi chú..." class="field-control search-input" />
              <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
            </div>
            <button type="button" id="plan-toggle-filters" class="btn btn-secondary mobile-only">
              <span>Bộ lọc</span>
              ${activeFilterCount > 0 ? `<span class="badge badge-primary tabular-nums">${activeFilterCount}</span>` : ''}
            </button>
          </div>
          <div class="flex-row">
            <button type="button" id="plan-reset-filters" class="btn btn-ghost btn-sm ${activeFilterCount > 0 || f.search ? '' : 'hidden'}">Xóa lọc</button>
            ${canEdit() ? `
              <button type="button" id="plan-tab-add-btn" class="btn btn-primary">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>
                <span>Thêm kế hoạch</span>
              </button>
            ` : ''}
          </div>
        </div>

        <div id="plan-filter-dropdowns" class="filter-grid-2 ${f.mobileExpanded ? 'open' : ''}">
          <select id="plan-filter-status" class="field-control" aria-label="Lọc trạng thái dự chi">
            <option value="all" ${f.status === 'all' ? 'selected' : ''}>Tất cả trạng thái</option>
            ${Object.entries(PLAN_STATUS_META).map(([k, m]) => `<option value="${k}" ${f.status === k ? 'selected' : ''}>${escapeHtml(m.label)}</option>`).join('')}
          </select>

          <select id="plan-filter-priority" class="field-control" aria-label="Lọc mức ưu tiên">
            <option value="all" ${f.priority === 'all' ? 'selected' : ''}>Tất cả mức ưu tiên</option>
            <option value="high" ${f.priority === 'high' ? 'selected' : ''}>Ưu tiên cao</option>
            <option value="medium" ${f.priority === 'medium' ? 'selected' : ''}>Trung bình</option>
            <option value="low" ${f.priority === 'low' ? 'selected' : ''}>Thấp</option>
          </select>
        </div>
      </section>

      <div id="plan-results-container">
        ${renderPlansResultsHtml()}
      </div>
    `;
  }

  // Tab 4: Báo cáo
  function matchesPeriod(dateStr, period) {
    if (period === 'all') return true;
    if (!isValidDateStr(dateStr)) return false;
    if (period.startsWith('year:')) return getYearKey(dateStr) === period.slice(5);
    if (period.startsWith('quarter:')) {
      const [y, q] = period.slice(8).split('-');
      const m = Number(dateStr.slice(5, 7));
      const qStart = (Number(q) - 1) * 3 + 1;
      const qEnd = qStart + 2;
      return getYearKey(dateStr) === y && m >= qStart && m <= qEnd;
    }
    if (/^\d{4}-\d{2}$/.test(period)) return getMonthKey(dateStr) === period;
    return true;
  }

  function getPeriodDisplayName(period) {
    if (period === 'all') return 'Toàn thời gian';
    if (period.startsWith('year:')) return `Năm ${period.slice(5)}`;
    if (period.startsWith('quarter:')) {
      const [y, q] = period.slice(8).split('-');
      return `Quý ${q}/${y}`;
    }
    if (/^\d{4}-\d{2}$/.test(period)) return formatMonthFull(period);
    return period;
  }

  function renderReportsTab() {
    const period = uiState.reportPeriod;
    const availableYears = [...new Set([
      ...appData.transactions.map(t => getYearKey(t.date)),
      ...appData.plans.map(p => getYearKey(p.targetDate))
    ].filter(Boolean))].sort().reverse();

    const availableMonths = [...new Set([
      ...appData.transactions.map(t => getMonthKey(t.date)),
      ...appData.plans.map(p => getMonthKey(p.targetDate))
    ].filter(Boolean))].sort().reverse();

    const periodTxs = appData.transactions.filter(t => matchesPeriod(t.date, period));
    const periodPlans = appData.plans.filter(p => p.status !== 'cancelled' && matchesPeriod(p.targetDate, period));

    let periodIncome = 0;
    let periodExpense = 0;
    periodTxs.forEach(t => {
      if (t.type === 'income') periodIncome += t.amount;
      else periodExpense += t.amount;
    });
    const periodNet = periodIncome - periodExpense;
    const savingRate = periodIncome > 0 ? Math.round((periodNet / periodIncome) * 100) : 0;

    let periodPlannedSum = 0;
    let periodPlanActualSum = 0;
    periodPlans.forEach(p => {
      periodPlannedSum += p.plannedAmount;
      periodPlanActualSum += getPlanActualAmount(p.id);
    });
    const disbursementRate = periodPlannedSum > 0 ? Math.round((periodPlanActualSum / periodPlannedSum) * 100) : 0;

    const mMap = new Map();
    periodTxs.forEach(t => {
      const mk = getMonthKey(t.date);
      if (!mk) return;
      if (!mMap.has(mk)) mMap.set(mk, { month: mk, count: 0, income: 0, expense: 0, planned: 0 });
      const entry = mMap.get(mk);
      entry.count++;
      if (t.type === 'income') entry.income += t.amount;
      else entry.expense += t.amount;
    });
    periodPlans.forEach(p => {
      const mk = getMonthKey(p.targetDate);
      if (!mk) return;
      if (!mMap.has(mk)) mMap.set(mk, { month: mk, count: 0, income: 0, expense: 0, planned: 0 });
      mMap.get(mk).planned += p.plannedAmount;
    });
    const monthlyRows = Array.from(mMap.values()).sort((a, b) => a.month.localeCompare(b.month));
    const activeBarMonth = (uiState.hoveredMonthKey && monthlyRows.find(m => m.month === uiState.hoveredMonthKey))
      || monthlyRows[monthlyRows.length - 1];

    const donutType = uiState.reportDonutType;
    const catMap = new Map();
    let donutTotal = 0;
    periodTxs.filter(t => t.type === donutType).forEach(t => {
      donutTotal += t.amount;
      const prev = catMap.get(t.category) || { category: t.category, count: 0, amount: 0 };
      prev.count++;
      prev.amount += t.amount;
      catMap.set(t.category, prev);
    });
    const donutItems = Array.from(catMap.values()).sort((a, b) => b.amount - a.amount);

    const fullCatRows = [];
    ['income', 'expense'].forEach(tp => {
      const subMap = new Map();
      let typeSum = 0;
      periodTxs.filter(t => t.type === tp).forEach(t => {
        typeSum += t.amount;
        const cur = subMap.get(t.category) || { category: t.category, type: tp, count: 0, amount: 0 };
        cur.count++;
        cur.amount += t.amount;
        subMap.set(t.category, cur);
      });
      Array.from(subMap.values()).sort((a, b) => b.amount - a.amount).forEach(item => {
        fullCatRows.push({ ...item, pct: typeSum > 0 ? (item.amount / typeSum) * 100 : 0 });
      });
    });

    let runningBalance = 0;
    const monthlyTableRows = monthlyRows.map(r => {
      runningBalance += (r.income - r.expense);
      return { ...r, runningBalance };
    });

    const earliestReportYear = availableYears.length ? availableYears[availableYears.length - 1] : '2024';
    const latestReportYear = availableYears.length ? availableYears[0] : getTodayISO().slice(0, 4);
    const quarterOptions = availableYears.flatMap(y => [
      { value: `quarter:${y}-4`, label: `Quý 4/${y} (T10–T12)` },
      { value: `quarter:${y}-3`, label: `Quý 3/${y} (T7–T9)` },
      { value: `quarter:${y}-2`, label: `Quý 2/${y} (T4–T6)` },
      { value: `quarter:${y}-1`, label: `Quý 1/${y} (T1–T3)` }
    ]);

    return `
      <section class="surface-card card-pad flex-between print-hidden">
        <div class="flex-wrap-row">
          <label for="report-period-select" class="text-xs font-medium text-muted">Kỳ báo cáo:</label>
          <select id="report-period-select" class="field-control" style="width:auto;">
            <option value="all" ${period === 'all' ? 'selected' : ''}>Tất cả dữ liệu (${escapeHtml(earliestReportYear)} – ${escapeHtml(latestReportYear)})</option>
            ${availableYears.map(y => `<option value="year:${escapeHtml(y)}" ${period === `year:${y}` ? 'selected' : ''}>Năm ${escapeHtml(y)}</option>`).join('')}
            ${quarterOptions.map(q => `<option value="${escapeHtml(q.value)}" ${period === q.value ? 'selected' : ''}>${escapeHtml(q.label)}</option>`).join('')}
            ${availableMonths.map(m => `<option value="${escapeHtml(m)}" ${period === m ? 'selected' : ''}>${escapeHtml(formatMonthFull(m))}</option>`).join('')}
          </select>
        </div>

        <div class="flex-wrap-row">
          <button type="button" id="btn-export-csv" class="btn btn-secondary btn-sm">Xuất CSV (Excel)</button>
          <button type="button" id="btn-export-json" class="btn btn-secondary btn-sm">Sao lưu JSON</button>
          <button type="button" id="btn-print-report" class="btn btn-secondary btn-sm">In báo cáo</button>
        </div>
      </section>

      <div class="print-only text-xs text-muted">
        Kỳ báo cáo: <strong>${escapeHtml(getPeriodDisplayName(period))}</strong> — Ngày in: ${formatDate(getTodayISO())}
      </div>

      <section class="kpi-grid">
        <div class="surface-card card-pad stack-xs">
          <div class="text-xs text-muted">Tổng Thu (${escapeHtml(getPeriodDisplayName(period))})</div>
          <div class="kpi-value tabular-nums text-success">+${formatCurrency(periodIncome)}</div>
        </div>
        <div class="surface-card card-pad stack-xs">
          <div class="text-xs text-muted">Tổng Chi (${escapeHtml(getPeriodDisplayName(period))})</div>
          <div class="kpi-value tabular-nums text-error">−${formatCurrency(periodExpense)}</div>
        </div>
        <div class="surface-card card-pad stack-xs">
          <div class="text-xs text-muted">Chênh lệch Thu – Chi</div>
          <div class="kpi-value tabular-nums ${periodNet >= 0 ? '' : 'text-error'}">${periodNet >= 0 ? '+' : ''}${formatCurrency(periodNet)}</div>
          <div class="text-xs text-muted tabular-nums">Tỷ lệ tích lũy: ${savingRate}%</div>
        </div>
        <div class="surface-card card-pad stack-xs">
          <div class="text-xs text-muted">Tỷ lệ giải ngân Dự chi</div>
          <div class="kpi-value tabular-nums text-primary">${disbursementRate}%</div>
          <div class="text-xs text-muted tabular-nums">${formatCurrency(periodPlanActualSum)} / ${formatCurrency(periodPlannedSum)}</div>
        </div>
      </section>

      <section class="two-col-grid">
        <div class="surface-card card-pad stack-sm" style="min-width:0;">
          <div class="flex-between">
            <div>
              <h2 class="section-title">Thu – Chi – Dự chi theo tháng</h2>
              <p class="text-xs text-muted">So sánh dòng tiền thực tế và kế hoạch dự toán</p>
            </div>
            <div class="flex-wrap-row text-xs">
              <span class="flex-row"><span style="width:10px;height:10px;border-radius:3px;background:var(--success);"></span>Thu</span>
              <span class="flex-row"><span style="width:10px;height:10px;border-radius:3px;background:var(--error);"></span>Chi</span>
              <span class="flex-row"><span style="width:10px;height:10px;border-radius:3px;background:var(--warning);"></span>Dự chi</span>
            </div>
          </div>

          ${activeBarMonth ? `
            <div class="surface-subtle flex-between text-xs" style="padding:8px 12px;">
              <span class="font-semibold">${escapeHtml(formatMonthFull(activeBarMonth.month))}</span>
              <div class="flex-wrap-row tabular-nums">
                <span class="text-success">Thu: +${formatCurrency(activeBarMonth.income)}</span>
                <span class="text-error">Chi: −${formatCurrency(activeBarMonth.expense)}</span>
                <span class="text-warning">Dự chi: ${formatCurrency(activeBarMonth.planned)}</span>
              </div>
            </div>
          ` : ''}

          <div id="report-bar-wrap">
            ${buildGroupedMonthlySvg(monthlyRows, [
              { key: 'income', label: 'Thu', color: 'var(--success)' },
              { key: 'expense', label: 'Chi', color: 'var(--error)' },
              { key: 'planned', label: 'Dự chi', color: 'var(--warning)' }
            ], { activeMonth: activeBarMonth ? activeBarMonth.month : null, ariaLabel: 'Biểu đồ Thu Chi Dự chi theo tháng' })}
          </div>
        </div>

        <div class="surface-card card-pad stack-sm" style="min-width:0;">
          <div class="flex-between">
            <div>
              <h2 class="section-title">Cơ cấu theo Danh mục</h2>
              <p class="text-xs text-muted">Chọn danh mục để xem chi tiết tỷ trọng</p>
            </div>
            <div class="segmented print-hidden" style="width:auto;">
              <button type="button" data-donut-type="expense" class="segmented-btn ${donutType === 'expense' ? 'badge-error font-semibold' : ''}" style="padding:5px 10px;font-size:12px;">Cơ cấu Chi</button>
              <button type="button" data-donut-type="income" class="segmented-btn ${donutType === 'income' ? 'badge-success font-semibold' : ''}" style="padding:5px 10px;font-size:12px;">Cơ cấu Thu</button>
            </div>
          </div>
          <div id="report-donut-wrap">
            ${buildDonutChartSvg(donutItems, donutType === 'expense' ? 'Tổng Chi' : 'Tổng Thu', donutTotal, uiState.selectedDonutCat)}
          </div>
        </div>
      </section>

      <section class="surface-card card-pad stack-sm">
        <div>
          <h2 class="section-title">So sánh Dự chi vs Thực chi theo hạng mục</h2>
          <p class="text-xs text-muted">Theo dõi mức độ bám sát ngân sách của các kế hoạch không bị hủy trong kỳ</p>
        </div>
        ${periodPlans.length === 0 ? `
          <div class="text-sm text-muted" style="padding:24px 0;text-align:center;">Chưa có kế hoạch dự chi nào trong kỳ báo cáo này.</div>
        ` : `
          <div class="stack-xs">
            ${periodPlans.map(p => {
              const actual = getPlanActualAmount(p.id);
              const maxScale = Math.max(p.plannedAmount, actual, 1);
              const plannedW = Math.round((p.plannedAmount / maxScale) * 100);
              const actualW = Math.round((actual / maxScale) * 100);
              const diff = p.plannedAmount - actual;
              const statusMeta = PLAN_STATUS_META[p.status] || PLAN_STATUS_META.planned;

              let diffBadge = `<span class="badge badge-muted tabular-nums">Còn lại ${formatCurrency(Math.max(0, diff))}</span>`;
              if (diff < 0) diffBadge = `<span class="badge badge-error tabular-nums">Vượt ${formatCurrency(Math.abs(diff))}</span>`;
              else if (p.status === 'completed' && diff > 0) diffBadge = `<span class="badge badge-success tabular-nums">Tiết kiệm ${formatCurrency(diff)}</span>`;
              else if (p.status === 'completed' && diff === 0) diffBadge = '<span class="badge badge-success">Đúng dự toán</span>';

              return `
                <div class="surface-subtle stack-xs" style="padding:12px;">
                  <div class="flex-between">
                    <div class="flex-wrap-row">
                      <span class="text-sm font-medium">${escapeHtml(p.title)}</span>
                      <span class="badge ${statusMeta.badgeClass}">${escapeHtml(statusMeta.label)}</span>
                    </div>
                    <div>${diffBadge}</div>
                  </div>
                  <div class="stack-xs text-xs tabular-nums">
                    <div class="flex-row">
                      <span class="text-muted" style="width:62px;flex-shrink:0;">Dự chi</span>
                      <div class="progress-track progress-track-sm" style="flex:1;">
                        <div class="progress-fill" style="width:${plannedW}%;background-color:var(--warning);"></div>
                      </div>
                      <span class="font-medium" style="width:110px;text-align:right;flex-shrink:0;">${formatCurrency(p.plannedAmount)}</span>
                    </div>
                    <div class="flex-row">
                      <span class="text-muted" style="width:62px;flex-shrink:0;">Thực chi</span>
                      <div class="progress-track progress-track-sm" style="flex:1;">
                        <div class="progress-fill" style="width:${actualW}%;background-color:${actual > p.plannedAmount ? 'var(--error)' : 'var(--primary)'};"></div>
                      </div>
                      <span class="font-semibold ${actual > p.plannedAmount ? 'text-error' : ''}" style="width:110px;text-align:right;flex-shrink:0;">${formatCurrency(actual)}</span>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </section>

      <section class="two-col-grid">
        <div class="surface-card card-pad stack-sm" style="min-width:0;">
          <h2 class="section-title">Bảng tổng hợp Thu – Chi theo tháng</h2>
          ${monthlyTableRows.length === 0 ? `
            <div class="text-sm text-muted" style="padding:20px 0;text-align:center;">Chưa có dữ liệu theo tháng.</div>
          ` : `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Tháng</th>
                    <th style="text-align:right;">GD</th>
                    <th style="text-align:right;">Thu</th>
                    <th style="text-align:right;">Chi</th>
                    <th style="text-align:right;">Tồn lũy kế</th>
                  </tr>
                </thead>
                <tbody class="tabular-nums">
                  ${monthlyTableRows.map(r => `
                    <tr>
                      <td class="font-medium" style="white-space:nowrap;">${escapeHtml(formatMonthLabel(r.month))}</td>
                      <td class="text-muted" style="text-align:right;">${r.count}</td>
                      <td class="text-success" style="text-align:right;white-space:nowrap;">+${formatCurrency(r.income)}</td>
                      <td class="text-error" style="text-align:right;white-space:nowrap;">−${formatCurrency(r.expense)}</td>
                      <td class="font-semibold ${r.runningBalance >= 0 ? '' : 'text-error'}" style="text-align:right;white-space:nowrap;">${formatCurrency(r.runningBalance)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>

        <div class="surface-card card-pad stack-sm" style="min-width:0;">
          <h2 class="section-title">Bảng tổng hợp theo danh mục</h2>
          ${fullCatRows.length === 0 ? `
            <div class="text-sm text-muted" style="padding:20px 0;text-align:center;">Chưa có dữ liệu danh mục.</div>
          ` : `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Danh mục</th>
                    <th>Loại</th>
                    <th style="text-align:right;">GD</th>
                    <th style="text-align:right;">Tổng tiền</th>
                    <th style="text-align:right;">Tỷ trọng</th>
                  </tr>
                </thead>
                <tbody class="tabular-nums">
                  ${fullCatRows.map(r => `
                    <tr>
                      <td class="font-medium">${escapeHtml(r.category)}</td>
                      <td style="white-space:nowrap;"><span class="badge ${r.type === 'income' ? 'badge-success' : 'badge-error'}">${r.type === 'income' ? 'Thu' : 'Chi'}</span></td>
                      <td class="text-muted" style="text-align:right;">${r.count}</td>
                      <td class="font-semibold" style="text-align:right;white-space:nowrap;">${formatCurrency(r.amount)}</td>
                      <td class="text-muted" style="text-align:right;">${r.pct.toFixed(1)}%</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </section>
    `;
  }

  // Tab 5 (Admin only): Quản trị & Google Sheet
  function renderAdminSettingsTab() {
    const stats = getFinancialSummary();
    const gasUrl = syncConfig ? syncConfig.gasUrl : '';
    const gasSecret = syncConfig ? syncConfig.secret : '';
    const isVercelCloudActive = Boolean(builtInCloudConfig && builtInCloudConfig.provider === 'vercel_api');
    const isGasActive = Boolean(syncConfig && syncConfig.provider === 'gas');

    return `
      <!-- Multi-User Cloud Sync Status -->
      <section class="surface-card card-pad stack-sm">
        <div class="flex-between">
          <div>
            <div class="flex-wrap-row">
              <h2 class="section-title">Đồng bộ đa thiết bị cho mọi thành viên (Vercel Cloud)</h2>
              ${isVercelCloudActive
                ? `<span class="badge badge-success">Đang bật · ${escapeHtml(getCloudProviderLabel(builtInCloudConfig))}</span>`
                : (isGasActive
                  ? '<span class="badge badge-success">Đang dùng Google Apps Script</span>'
                  : '<span class="badge badge-warning">Chưa bật cơ sở dữ liệu dùng chung</span>'
                )
              }
            </div>
            <p class="text-xs text-muted" style="margin-top:4px;">
              ${isVercelCloudActive
                ? 'Mọi khoản Thu/Chi và Dự chi bạn tạo tự động lưu lên máy chủ Vercel và đồng bộ tức thì sang máy tính & điện thoại của toàn bộ thành viên khác.'
                : 'Hiện trình duyệt chỉ lưu dữ liệu cục bộ trên thiết bị này. Để các thành viên khác xem được ngay khoản vừa tạo, hãy gắn miễn phí Upstash Redis trên Vercel (30 giây) hoặc gắn link Google Apps Script bên dưới.'
              }
            </p>
          </div>
          <div class="flex-row">
            <button type="button" id="admin-cloud-recheck-btn" class="btn btn-secondary btn-sm">Kiểm tra &amp; Đồng bộ ngay</button>
          </div>
        </div>
        ${!isVercelCloudActive && !isGasActive ? `
          <div class="surface-subtle stack-xs" style="padding:12px;">
            <div class="text-xs font-semibold">Cách bật đồng bộ tự động trên Vercel (Miễn phí, làm 1 lần):</div>
            <ol class="text-xs text-muted" style="margin:0;padding-left:18px;line-height:1.6;">
              <li>Vào Dashboard project <strong>quy-khoi-bao-hanh-bravo-web</strong> trên Vercel → chọn tab <strong>Storage</strong>.</li>
              <li>Bấm <strong>Create Database</strong> → chọn <strong>Upstash Redis</strong> (gói Free) → bấm <strong>Connect</strong> vào project này.</li>
              <li>Chọn tab <strong>Deployments</strong> → bấm <strong>Redeploy</strong> 1 lần là xong — toàn bộ trang công khai và trang Admin sẽ tự động đồng bộ!</li>
            </ol>
          </div>
        ` : ''}
      </section>

      <!-- Source Spreadsheet & Live Sync -->
      <section class="surface-card card-pad stack-md">
        <div class="flex-between">
          <div>
            <h2 class="section-title">Kết nối Google Sheet — Tiền quỹ phòng</h2>
            <p class="text-xs text-muted">Nguồn dữ liệu gốc đang hiển thị ${appData.transactions.length} giao dịch với số dư ${formatCurrency(stats.currentBalance)}</p>
          </div>
          <a href="${SOURCE_SHEET_URL}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
            Mở Google Sheet gốc ↗
          </a>
        </div>

        <div class="two-col-grid">
          <!-- Method 1: 2-Way Apps Script -->
          <div class="surface-subtle card-pad stack-sm">
            <div>
              <div class="flex-between">
                <h3 class="text-sm font-semibold">Cách 1: Đồng bộ 2 chiều qua Google Apps Script</h3>
                <span class="badge badge-primary">Khuyên dùng</span>
              </div>
              <p class="text-xs text-muted" style="margin-top:4px;">Ghi/sửa/xóa từ trang Admin tự động đẩy thẳng lên Google Sheet và đồng bộ sang trang công khai cho cả khối.</p>
            </div>

            <div class="stack-xs">
              <label for="admin-gas-url" class="text-xs font-medium text-muted">URL Web App Google Apps Script (/exec)</label>
              <input id="admin-gas-url" type="url" value="${escapeHtml(gasUrl)}" placeholder="https://script.google.com/macros/s/.../exec" class="field-control" />
            </div>

            <div class="stack-xs">
              <label for="admin-gas-secret" class="text-xs font-medium text-muted">Mã bảo mật đọc dữ liệu (tùy chọn)</label>
              <input id="admin-gas-secret" type="text" value="${escapeHtml(gasSecret)}" placeholder="Để trống nếu cho phép trang công khai đọc tự do" class="field-control" />
            </div>

            <div id="admin-gas-feedback" class="hidden text-xs" style="padding:8px 10px;border-radius:8px;"></div>

            <div class="flex-wrap-row">
              <button type="button" id="admin-gas-connect-btn" class="btn btn-primary btn-sm">Kết nối &amp; Kiểm tra</button>
              <button type="button" id="admin-gas-pull-btn" class="btn btn-secondary btn-sm ${syncConfig ? '' : 'hidden'}">Tải từ Google Sheet về</button>
              <button type="button" id="admin-gas-push-btn" class="btn btn-secondary btn-sm ${syncConfig ? '' : 'hidden'}">Đẩy lên Google Sheet</button>
              <button type="button" id="admin-gas-disconnect-btn" class="btn btn-ghost btn-sm text-error ${syncConfig ? '' : 'hidden'}">Ngắt kết nối</button>
            </div>

            <div class="stack-xs" style="padding-top:8px;border-top:1px solid var(--border);">
              <div class="flex-between">
                <span class="text-xs font-semibold">Chia sẻ link đồng bộ cho Trang công khai</span>
                <button type="button" id="admin-gen-public-link-btn" class="btn btn-secondary btn-sm">Tạo &amp; Sao chép link</button>
              </div>
              <input id="admin-public-link-preview" type="text" readonly class="field-control hidden text-xs tabular-nums" aria-label="Link trang công khai đã cấu hình đồng bộ" />
            </div>

            <details style="padding-top:6px;">
              <summary class="text-xs font-semibold" style="cursor:pointer;">Hướng dẫn gắn Apps Script vào Google Sheet "Tiền quỹ phòng"</summary>
              <div class="stack-xs" style="margin-top:8px;">
                <ol class="text-xs text-muted" style="margin:0;padding-left:18px;line-height:1.6;">
                  <li>Mở Google Sheet <strong>Tiền quỹ phòng</strong> → <strong>Tiện ích mở rộng</strong> → <strong>Apps Script</strong>.</li>
                  <li>Dán toàn bộ mã trong tệp <code>google-apps-script.gs</code> (hoặc bấm nút sao chép bên dưới) rồi lưu lại.</li>
                  <li>Chọn <strong>Triển khai (Deploy)</strong> → <strong>Tùy chọn triển khai mới</strong> → <strong>Ứng dụng web</strong> → Thực thi dưới tên <strong>Tôi</strong>, Quyền truy cập <strong>Bất kỳ ai (Anyone)</strong>.</li>
                  <li>Dán link <code>/exec</code> vào ô URL ở trên và bấm <strong>Kết nối &amp; Kiểm tra</strong>.</li>
                </ol>
                <div class="flex-row">
                  <button type="button" id="admin-copy-gas-btn" class="btn btn-secondary btn-sm">Sao chép mã google-apps-script.gs</button>
                </div>
                <pre class="code-pre" id="admin-gas-code-pre">${escapeHtml(fullGasCodeCache || GAS_SCRIPT_SNIPPET)}</pre>
              </div>
            </details>
          </div>

          <!-- Method 2: Direct 1-Way Public Sheet CSV Import -->
          <div class="surface-subtle card-pad stack-sm">
            <div>
              <h3 class="text-sm font-semibold">Cách 2: Kéo trực tiếp từ Google Sheet (1 chiều)</h3>
              <p class="text-xs text-muted" style="margin-top:4px;">Đọc trực tiếp các tab (<code>Năm 2024</code>, <code>Năm 2025</code>, <code>Năm 2026</code>) nếu Google Sheet đã bật chia sẻ "Bất kỳ ai có liên kết đều có thể xem".</p>
            </div>

            <div class="stack-xs">
              <label for="direct-sheet-id" class="text-xs font-medium text-muted">Spreadsheet ID</label>
              <input id="direct-sheet-id" type="text" value="${escapeHtml(appData.sourceSpreadsheetId || SOURCE_SHEET_ID)}" class="field-control tabular-nums" />
            </div>

            <div class="stack-xs">
              <label for="direct-sheet-tabs" class="text-xs font-medium text-muted">Tên các tab cần đọc (cách nhau bởi dấu phẩy)</label>
              <input id="direct-sheet-tabs" type="text" value="Năm 2024, Năm 2025, Năm 2026" class="field-control" />
            </div>

            <div id="direct-import-feedback" class="hidden text-xs" style="padding:8px 10px;border-radius:8px;"></div>

            <div class="flex-wrap-row">
              <button type="button" id="direct-sheet-import-btn" class="btn btn-primary btn-sm">Kéo trực tiếp từ Google Sheet</button>
            </div>

            <div class="stack-xs" style="padding-top:10px;border-top:1px solid var(--border);">
              <h4 class="text-xs font-semibold">Sao lưu &amp; Khôi phục dữ liệu</h4>
              <div class="flex-wrap-row">
                <button type="button" id="admin-reload-snapshot-btn" class="btn btn-secondary btn-sm">Nạp lại dữ liệu chuẩn từ Google Sheet</button>
                <button type="button" id="admin-import-json-btn" class="btn btn-secondary btn-sm">Khôi phục JSON</button>
                <button type="button" id="admin-export-json-btn" class="btn btn-secondary btn-sm">Sao lưu JSON</button>
                ${'showSaveFilePicker' in window ? `<button type="button" id="admin-attach-file-btn" class="btn btn-secondary btn-sm">${autoSaveFileHandle ? 'Đổi file tự lưu JSON' : 'Gắn file tự lưu JSON'}</button>` : ''}
                <button type="button" id="admin-clear-all-btn" class="btn btn-ghost btn-sm text-error">Xóa trắng sổ</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Admin Account & Password -->
      <section class="surface-card card-pad stack-sm">
        <div class="flex-between">
          <div>
            <h2 class="section-title">Tài khoản Quản trị Admin</h2>
            <p class="text-xs text-muted">Tên đăng nhập hiện tại: <strong>${escapeHtml(adminSession.username)}</strong> · Trạng thái: <strong>Đang ghi nhớ đăng nhập bền vững</strong></p>
          </div>
          <button type="button" id="settings-logout-btn" class="btn btn-secondary btn-sm text-error">Đăng xuất</button>
        </div>

        <form id="change-pass-form" class="form-grid-2" style="max-width:680px;" novalidate>
          <div class="stack-xs">
            <label for="cp-current" class="text-xs font-medium text-muted">Mật khẩu hiện tại</label>
            <input id="cp-current" type="password" autocomplete="current-password" class="field-control" required />
          </div>
          <div class="stack-xs">
            <label for="cp-new" class="text-xs font-medium text-muted">Mật khẩu mới (tối thiểu 8 ký tự)</label>
            <input id="cp-new" type="password" autocomplete="new-password" class="field-control" required />
          </div>
          <div class="stack-xs">
            <label for="cp-confirm" class="text-xs font-medium text-muted">Xác nhận mật khẩu mới</label>
            <input id="cp-confirm" type="password" autocomplete="new-password" class="field-control" required />
          </div>
          <div class="stack-xs" style="justify-content:flex-end;">
            <button type="submit" class="btn btn-primary">Đổi mật khẩu Admin</button>
          </div>
          <p id="cp-feedback" class="hidden text-xs" style="grid-column:1 / -1;"></p>
        </form>
      </section>
    `;
  }

  // Admin Login View
  function renderAdminLoginView() {
    return `
      <main class="login-shell">
        <div class="login-card stack-md">
          <div class="flex-row">
            <div class="brand-logo badge-primary" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 2.5L4.5 5.8v5.7c0 4.9 3.2 9.4 7.5 10.7 4.3-1.3 7.5-5.8 7.5-10.7V5.8L12 2.5z" />
                <path d="M9.5 8.5h3.2a2 2 0 0 1 0 4H9.5v-4zm0 4h3.6a2.1 2.1 0 0 1 0 4.2H9.5v-4.2z" />
              </svg>
            </div>
            <div>
              <h1 class="brand-title">Quản trị Quỹ Bravo</h1>
              <p class="brand-subtitle">Đăng nhập quyền Admin để chỉnh sửa &amp; đồng bộ quỹ</p>
            </div>
          </div>

          <form id="admin-login-form" class="stack-sm" novalidate>
            <div class="stack-xs">
              <label for="login-username" class="text-xs font-medium text-muted">Tên đăng nhập</label>
              <input id="login-username" type="text" autocomplete="username" placeholder="Nhập tên đăng nhập Admin..." class="field-control" required />
            </div>

            <div class="stack-xs">
              <label for="login-password" class="text-xs font-medium text-muted">Mật khẩu</label>
              <div class="password-wrap">
                <input id="login-password" type="${uiState.loginShowPass ? 'text' : 'password'}" autocomplete="current-password" placeholder="Nhập mật khẩu..." class="field-control" style="padding-right:54px;" required />
                <button type="button" id="toggle-login-pass" class="password-toggle-btn">${uiState.loginShowPass ? 'Ẩn' : 'Hiện'}</button>
              </div>
            </div>

            <label class="flex-row text-xs" style="cursor:pointer;">
              <input id="login-remember" type="checkbox" checked />
              <span>Ghi nhớ đăng nhập trên thiết bị này (không hỏi lại khi tải lại trang)</span>
            </label>

            <div id="login-error-box" class="${uiState.loginError ? '' : 'hidden'} badge-error text-xs" style="padding:8px 10px;border-radius:8px;">
              ${escapeHtml(uiState.loginError)}
            </div>

            <button type="submit" id="login-submit-btn" class="btn btn-primary" style="width:100%;padding:10px 14px;">
              Đăng nhập Quản trị
            </button>
          </form>

          <div class="flex-between" style="padding-top:10px;border-top:1px solid var(--border);">
            <a href="./index.html" class="text-xs font-medium">← Quay lại trang theo dõi công khai</a>
            <span class="text-xs text-muted">Khối Bảo hành Bravo</span>
          </div>
        </div>
      </main>
    `;
  }

  // Export / Import
  function csvEscape(val) {
    const s = String(val === null || val === undefined ? '' : val);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function exportPeriodCsv() {
    const period = uiState.reportPeriod;
    const balanceMap = computeRunningBalances(appData.transactions);
    const rows = sortReverseChronological(appData.transactions.filter(t => matchesPeriod(t.date, period)));

    let totalIn = 0;
    let totalOut = 0;
    rows.forEach(r => { if (r.type === 'income') totalIn += r.amount; else totalOut += r.amount; });

    const lines = [
      ['BÁO CÁO QUỸ KHỐI BẢO HÀNH BRAVO', getPeriodDisplayName(period)].map(csvEscape).join(','),
      ['Ngày', 'Loại', 'Danh mục', 'Nội dung', 'Thu (VNĐ)', 'Chi (VNĐ)', 'Dư sau GD (VNĐ)', 'Ghi chú'].map(csvEscape).join(',')
    ];

    rows.forEach(tx => {
      lines.push([
        formatDate(tx.date),
        tx.type === 'income' ? 'Thu' : 'Chi',
        tx.category,
        tx.title,
        tx.type === 'income' ? tx.amount : 0,
        tx.type === 'expense' ? tx.amount : 0,
        balanceMap.get(tx.id) || 0,
        tx.note
      ].map(csvEscape).join(','));
    });

    lines.push('');
    lines.push(['TỔNG HỢP KỲ BÁO CÁO', ''].map(csvEscape).join(','));
    lines.push(['Tổng Thu', totalIn].map(csvEscape).join(','));
    lines.push(['Tổng Chi', totalOut].map(csvEscape).join(','));
    lines.push(['Chênh lệch Thu - Chi', totalIn - totalOut].map(csvEscape).join(','));

    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bao-cao-quy-bravo-${period.replace(/:/g, '-')}-${getTodayISO()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Đã xuất file CSV (chuẩn tiếng Việt Excel).', 'success');
  }

  function exportJsonBackup() {
    const blob = new Blob([JSON.stringify(appData, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sao-luu-quy-bravo-${getTodayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Đã tải xuống bản sao lưu JSON.', 'success');
  }

  function handleJsonImport(file) {
    if (!file || !canEdit()) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        if (!parsed || !Array.isArray(parsed.transactions) || !Array.isArray(parsed.plans)) {
          showToast('File JSON không đúng cấu trúc sao lưu của Quỹ Bravo.', 'error');
          return;
        }
        const prevVersion = appData.version || 0;
        appData = normalizeData(parsed);
        appData.version = prevVersion;
        persistDataLocally(appData);
        renderApp();
        showToast(`Đã khôi phục ${appData.transactions.length} giao dịch và ${appData.plans.length} kế hoạch.`, 'success');
      } catch (err) {
        showToast('Không thể đọc file JSON. Vui lòng kiểm tra định dạng tệp.', 'error');
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  // Main Shell & Event Wiring
  function renderShellHtml() {
    const stats = getFinancialSummary();
    const editMode = canEdit();
    const txYears = appData.transactions.map(t => getYearKey(t.date)).filter(Boolean).sort();
    const minYear = txYears.length ? txYears[0] : '2024';
    const maxYear = stats.latestYear || getTodayISO().slice(0, 4);

    return `
      <div class="app-shell">
        <header class="surface-card card-pad">
          <div class="header-top">
            <div class="brand-row">
              <div class="brand-logo badge-primary" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 2.5L4.5 5.8v5.7c0 4.9 3.2 9.4 7.5 10.7 4.3-1.3 7.5-5.8 7.5-10.7V5.8L12 2.5z" />
                  <path d="M9.5 8.5h3.2a2 2 0 0 1 0 4H9.5v-4zm0 4h3.6a2.1 2.1 0 0 1 0 4.2H9.5v-4.2z" />
                </svg>
              </div>
              <div style="min-width:0;">
                <div class="flex-wrap-row">
                  <h1 class="brand-title truncate">Quỹ khối bảo hành Bravo</h1>
                  ${editMode
                    ? `<span class="badge badge-primary">Admin: ${escapeHtml(adminSession.username)}</span>`
                    : '<span class="badge badge-muted">Chế độ xem công khai</span>'
                  }
                </div>
                <p class="brand-subtitle">Nguồn dữ liệu: Google Sheet Tiền quỹ phòng (${escapeHtml(minYear)} – ${escapeHtml(maxYear)}) · Thu Chi, Dự chi &amp; Báo cáo</p>
              </div>
            </div>

            <div class="header-actions print-hidden">
              ${editMode ? `
                <button id="header-add-tx-btn" type="button" class="btn btn-primary">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>
                  <span>Ghi Thu/Chi</span>
                </button>
                <button id="header-add-plan-btn" type="button" class="btn btn-secondary">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M12 14v4M10 16h4"/></svg>
                  <span>Lên Dự chi</span>
                </button>
                <a href="./index.html" class="btn btn-secondary">Trang công khai</a>
                <button id="header-logout-btn" type="button" class="btn btn-ghost text-error">Đăng xuất</button>
              ` : `
                <button id="public-refresh-btn" type="button" class="btn btn-secondary">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
                  <span>Làm mới dữ liệu</span>
                </button>
              `}
            </div>
          </div>

          ${editMode ? `
          <div class="sync-status-bar print-hidden" id="sync-status-bar">
            <div class="sync-status-left">
              <span class="sync-dot" id="sync-status-dot" style="background-color: var(--success);"></span>
              <span id="sync-status-text" class="truncate">Đang kiểm tra trạng thái lưu trữ...</span>
            </div>
            <div class="sync-status-actions">
              <button id="sync-now-btn" type="button" class="btn btn-secondary btn-sm ${getActiveCloudConfig() ? '' : 'hidden'}">Đồng bộ ngay</button>
              <button id="goto-admin-sync-btn" type="button" class="btn btn-secondary btn-sm">Cài đặt đồng bộ</button>
            </div>
          </div>
          ` : ''}

          <nav aria-label="Điều hướng chính" class="nav-tabs print-hidden" id="main-tabs">
            <button type="button" data-tab="overview" class="tab-btn ${uiState.activeTab === 'overview' ? 'active' : ''}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>
              <span>Tổng quan</span>
            </button>
            <button type="button" data-tab="transactions" class="tab-btn ${uiState.activeTab === 'transactions' ? 'active' : ''}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>
              <span>Sổ Thu Chi</span>
              <span id="nav-badge-tx" class="badge badge-muted tabular-nums">${appData.transactions.length}</span>
            </button>
            <button type="button" data-tab="plans" class="tab-btn ${uiState.activeTab === 'plans' ? 'active' : ''}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
              <span>Kế hoạch Dự chi</span>
              <span id="nav-badge-plans" class="badge badge-primary tabular-nums">${stats.activePlanCount}</span>
            </button>
            <button type="button" data-tab="reports" class="tab-btn ${uiState.activeTab === 'reports' ? 'active' : ''}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/></svg>
              <span>Báo cáo</span>
            </button>
            ${editMode ? `
              <button type="button" data-tab="admin" class="tab-btn ${uiState.activeTab === 'admin' ? 'active' : ''}">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
                <span>Quản trị &amp; Google Sheet</span>
              </button>
            ` : ''}
          </nav>
        </header>

        <main id="tab-content-root" class="stack-md"></main>
      </div>
    `;
  }

  function logoutAdmin() {
    adminSession = null;
    lsSetJson(LS_ADMIN_SESSION_KEY, null);
    ssSetJson(SS_ADMIN_SESSION_KEY, null);
    idbSet('adminSession', null);
    uiState.activeTab = 'overview';
    uiState.loginError = '';
    renderApp();
    showToast('Đã đăng xuất khỏi quyền Quản trị.', 'info');
  }

  function bindLoginEvents() {
    const form = document.getElementById('admin-login-form');
    const togglePass = document.getElementById('toggle-login-pass');
    const passInput = document.getElementById('login-password');

    if (togglePass && passInput) {
      togglePass.addEventListener('click', () => {
        uiState.loginShowPass = !uiState.loginShowPass;
        passInput.type = uiState.loginShowPass ? 'text' : 'password';
        togglePass.textContent = uiState.loginShowPass ? 'Ẩn' : 'Hiện';
      });
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('login-username').value.trim();
        const password = document.getElementById('login-password').value;
        const remember = document.getElementById('login-remember').checked;
        const errBox = document.getElementById('login-error-box');
        const submitBtn = document.getElementById('login-submit-btn');

        if (!username || !password) {
          uiState.loginError = 'Vui lòng nhập đầy đủ Tên đăng nhập và Mật khẩu.';
          errBox.textContent = uiState.loginError;
          errBox.classList.remove('hidden');
          return;
        }

        const candidateHash = hashAdminCredential(username, password);
        let authenticated = (
          username.toLowerCase() === adminCred.username.trim().toLowerCase() &&
          candidateHash === adminCred.passHash
        );

        const activeCfg = getActiveCloudConfig();
        if (activeCfg && navigator.onLine) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Đang xác thực...';
          try {
            const res = await cloudPostState(activeCfg, {
              action: 'verify_admin',
              adminUser: username,
              adminPassHash: candidateHash
            });
            if (res && res.ok) {
              authenticated = true;
              adminCred = { username: res.adminUser || username, passHash: candidateHash };
              persistAdminCred(adminCred);
            } else if (res && res.error === 'WRONG_ADMIN_CREDENTIALS') {
              authenticated = false;
            }
          } catch (err) {
            // Fallback to local credential verification if offline/network issue
          }
          submitBtn.disabled = false;
          submitBtn.textContent = 'Đăng nhập Quản trị';
        }

        if (!authenticated) {
          uiState.loginError = 'Tên đăng nhập hoặc mật khẩu Admin không chính xác.';
          errBox.textContent = uiState.loginError;
          errBox.classList.remove('hidden');
          return;
        }

        uiState.loginError = '';
        adminSession = {
          username: adminCred.username,
          passHash: candidateHash,
          loggedInAt: new Date().toISOString(),
          remember
        };

        if (remember) {
          lsSetJson(LS_ADMIN_SESSION_KEY, adminSession);
          idbSet('adminSession', adminSession);
          ssSetJson(SS_ADMIN_SESSION_KEY, null);
        } else {
          ssSetJson(SS_ADMIN_SESSION_KEY, adminSession);
          lsSetJson(LS_ADMIN_SESSION_KEY, null);
          idbSet('adminSession', null);
        }

        renderApp();
        showToast(`Đăng nhập thành công (${adminSession.username}).`, 'success');

        const postLoginCfg = getActiveCloudConfig();
        if (postLoginCfg && navigator.onLine) {
          if (syncRuntime.pending || lsGetJson(LS_LOCAL_DIRTY_KEY)) {
            pushToCloud({ silent: true });
          } else {
            pullFromCloud({ silent: true });
          }
        } else if (!postLoginCfg) {
          probeBuiltInCloudApi({ silent: true });
        }
      });
    }
  }

  function bindTabEvents() {
    const root = document.getElementById('tab-content-root');
    if (!root) return;

    root.querySelectorAll('[data-goto-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        uiState.activeTab = btn.getAttribute('data-goto-tab');
        renderApp();
      });
    });

    if (uiState.activeTab === 'overview') {
      root.querySelectorAll('#overview-chart-wrap .chart-month-group').forEach(grp => {
        grp.addEventListener('click', () => {
          uiState.hoveredOverviewMonth = grp.getAttribute('data-month');
          renderApp();
        });
      });
      const emptyPlanBtn = document.getElementById('overview-empty-add-plan');
      if (emptyPlanBtn) emptyPlanBtn.addEventListener('click', () => openPlanModal());
    }

    if (uiState.activeTab === 'transactions') {
      const searchInput = document.getElementById('tx-search');
      const yearSel = document.getElementById('tx-filter-year');
      const typeSel = document.getElementById('tx-filter-type');
      const catSel = document.getElementById('tx-filter-category');
      const monthSel = document.getElementById('tx-filter-month');
      const methodSel = document.getElementById('tx-filter-method');
      const resetBtn = document.getElementById('tx-reset-filters');
      const toggleBtn = document.getElementById('tx-toggle-filters');
      const dropdownWrap = document.getElementById('tx-filter-dropdowns');

      const resetAllTxFilters = () => {
        uiState.txFilters = { search: '', year: 'all', type: 'all', category: 'all', month: 'all', method: 'all', mobileExpanded: uiState.txFilters.mobileExpanded };
        renderApp();
      };

      const refreshTxResults = () => {
        const container = document.getElementById('tx-results-container');
        if (container) container.innerHTML = renderTransactionsResultsHtml();
        const f = uiState.txFilters;
        const hasFilter = f.year !== 'all' || f.type !== 'all' || f.category !== 'all' || f.month !== 'all' || f.method !== 'all' || Boolean(f.search.trim());
        if (resetBtn) resetBtn.classList.toggle('hidden', !hasFilter);
        const emptyReset = document.getElementById('empty-reset-tx-filter');
        if (emptyReset) emptyReset.addEventListener('click', resetAllTxFilters);
      };

      if (searchInput) searchInput.addEventListener('input', () => { uiState.txFilters.search = searchInput.value; refreshTxResults(); });
      if (yearSel) yearSel.addEventListener('change', () => { uiState.txFilters.year = yearSel.value; refreshTxResults(); });
      if (typeSel) typeSel.addEventListener('change', () => { uiState.txFilters.type = typeSel.value; refreshTxResults(); });
      if (catSel) catSel.addEventListener('change', () => { uiState.txFilters.category = catSel.value; refreshTxResults(); });
      if (monthSel) monthSel.addEventListener('change', () => { uiState.txFilters.month = monthSel.value; refreshTxResults(); });
      if (methodSel) methodSel.addEventListener('change', () => { uiState.txFilters.method = methodSel.value; refreshTxResults(); });
      if (resetBtn) resetBtn.addEventListener('click', resetAllTxFilters);

      const emptyReset = document.getElementById('empty-reset-tx-filter');
      if (emptyReset) emptyReset.addEventListener('click', resetAllTxFilters);

      if (toggleBtn && dropdownWrap) {
        toggleBtn.addEventListener('click', () => {
          uiState.txFilters.mobileExpanded = !uiState.txFilters.mobileExpanded;
          dropdownWrap.classList.toggle('open', uiState.txFilters.mobileExpanded);
        });
      }

      const addTxBtn = document.getElementById('tx-tab-add-btn');
      if (addTxBtn) addTxBtn.addEventListener('click', () => openTransactionModal());
    }

    if (uiState.activeTab === 'plans') {
      const searchInput = document.getElementById('plan-search');
      const statusSel = document.getElementById('plan-filter-status');
      const prioSel = document.getElementById('plan-filter-priority');
      const resetBtn = document.getElementById('plan-reset-filters');
      const toggleBtn = document.getElementById('plan-toggle-filters');
      const dropdownWrap = document.getElementById('plan-filter-dropdowns');

      const resetAllPlanFilters = () => {
        uiState.planFilters = { search: '', status: 'all', priority: 'all', mobileExpanded: uiState.planFilters.mobileExpanded };
        renderApp();
      };

      const refreshPlanResults = () => {
        const container = document.getElementById('plan-results-container');
        if (container) container.innerHTML = renderPlansResultsHtml();
        const f = uiState.planFilters;
        const hasFilter = f.status !== 'all' || f.priority !== 'all' || Boolean(f.search.trim());
        if (resetBtn) resetBtn.classList.toggle('hidden', !hasFilter);
        const emptyReset = document.getElementById('empty-reset-plan-filter');
        if (emptyReset) emptyReset.addEventListener('click', resetAllPlanFilters);
        const emptyAdd = document.getElementById('empty-add-plan-btn');
        if (emptyAdd) emptyAdd.addEventListener('click', () => openPlanModal());
      };

      if (searchInput) searchInput.addEventListener('input', () => { uiState.planFilters.search = searchInput.value; refreshPlanResults(); });
      if (statusSel) statusSel.addEventListener('change', () => { uiState.planFilters.status = statusSel.value; refreshPlanResults(); });
      if (prioSel) prioSel.addEventListener('change', () => { uiState.planFilters.priority = prioSel.value; refreshPlanResults(); });
      if (resetBtn) resetBtn.addEventListener('click', resetAllPlanFilters);

      const emptyReset = document.getElementById('empty-reset-plan-filter');
      if (emptyReset) emptyReset.addEventListener('click', resetAllPlanFilters);
      const emptyAdd = document.getElementById('empty-add-plan-btn');
      if (emptyAdd) emptyAdd.addEventListener('click', () => openPlanModal());

      if (toggleBtn && dropdownWrap) {
        toggleBtn.addEventListener('click', () => {
          uiState.planFilters.mobileExpanded = !uiState.planFilters.mobileExpanded;
          dropdownWrap.classList.toggle('open', uiState.planFilters.mobileExpanded);
        });
      }

      const addPlanBtn = document.getElementById('plan-tab-add-btn');
      if (addPlanBtn) addPlanBtn.addEventListener('click', () => openPlanModal());
    }

    if (uiState.activeTab === 'reports') {
      const periodSel = document.getElementById('report-period-select');
      if (periodSel) {
        periodSel.addEventListener('change', () => {
          uiState.reportPeriod = periodSel.value;
          uiState.hoveredMonthKey = null;
          uiState.selectedDonutCat = null;
          renderApp();
        });
      }

      root.querySelectorAll('[data-donut-type]').forEach(btn => {
        btn.addEventListener('click', () => {
          uiState.reportDonutType = btn.getAttribute('data-donut-type');
          uiState.selectedDonutCat = null;
          renderApp();
        });
      });

      root.querySelectorAll('#report-bar-wrap .chart-month-group').forEach(grp => {
        grp.addEventListener('click', () => {
          uiState.hoveredMonthKey = grp.getAttribute('data-month');
          renderApp();
        });
      });

      root.querySelectorAll('[data-cat], [data-donut-legend]').forEach(el => {
        el.addEventListener('click', () => {
          const cat = el.getAttribute('data-cat') || el.getAttribute('data-donut-legend');
          uiState.selectedDonutCat = uiState.selectedDonutCat === cat ? null : cat;
          renderApp();
        });
      });

      const btnCsv = document.getElementById('btn-export-csv');
      const btnJson = document.getElementById('btn-export-json');
      const btnPrint = document.getElementById('btn-print-report');
      if (btnCsv) btnCsv.addEventListener('click', exportPeriodCsv);
      if (btnJson) btnJson.addEventListener('click', exportJsonBackup);
      if (btnPrint) btnPrint.addEventListener('click', () => window.print());
    }

    if (uiState.activeTab === 'admin' && canEdit()) {
      const cloudRecheckBtn = document.getElementById('admin-cloud-recheck-btn');
      if (cloudRecheckBtn) {
        cloudRecheckBtn.addEventListener('click', async () => {
          if (syncConfig) {
            if (syncRuntime.pending || lsGetJson(LS_LOCAL_DIRTY_KEY)) await pushToCloud({ silent: false });
            else await pullFromCloud({ silent: false });
            return;
          }
          const ok = await probeBuiltInCloudApi({ silent: false });
          if (!ok) {
            showToast('Chưa phát hiện cơ sở dữ liệu đám mây trên Vercel. Hãy làm theo 3 bước ở khung hướng dẫn hoặc gắn link Google Apps Script.', 'warning');
          }
        });
      }

      const gasFeedback = document.getElementById('admin-gas-feedback');
      const setGasFeedback = (msg, isErr = false) => {
        if (!gasFeedback) return;
        gasFeedback.textContent = msg;
        gasFeedback.className = `text-xs ${isErr ? 'badge-error' : 'badge-success'}`;
      };

      const directFeedback = document.getElementById('direct-import-feedback');
      const setDirectFeedback = (msg, isErr = false) => {
        if (!directFeedback) return;
        directFeedback.textContent = msg;
        directFeedback.className = `text-xs ${isErr ? 'badge-error' : 'badge-success'}`;
      };

      if (!fullGasCodeCache) {
        fetch('./google-apps-script.gs').then(r => r.ok ? r.text() : '').then(txt => {
          if (txt) {
            fullGasCodeCache = txt;
            const pre = document.getElementById('admin-gas-code-pre');
            if (pre) pre.textContent = txt;
          }
        }).catch(() => {});
      }

      document.getElementById('admin-copy-gas-btn').addEventListener('click', async () => {
        const txt = fullGasCodeCache || GAS_SCRIPT_SNIPPET;
        try {
          await navigator.clipboard.writeText(txt);
          showToast('Đã sao chép mã Google Apps Script.', 'success');
        } catch (err) {
          showToast('Vui lòng chọn và sao chép thủ công mã ở khung bên dưới.', 'info');
        }
      });

      document.getElementById('admin-gas-connect-btn').addEventListener('click', async () => {
        const url = document.getElementById('admin-gas-url').value.trim();
        const secret = document.getElementById('admin-gas-secret').value.trim();
        const cfg = normalizeSyncConfig({ provider: 'gas', gasUrl: url, secret });
        if (!cfg) {
          setGasFeedback('Vui lòng nhập URL Web App (/exec) hợp lệ.', true);
          return;
        }
        setGasFeedback('Đang kiểm tra kết nối Google Apps Script...');
        try {
          const authCheck = await cloudPostState(cfg, {
            action: 'verify_admin',
            adminUser: adminSession.username,
            adminPassHash: adminSession.passHash
          });
          if (!authCheck || authCheck.ok === false) {
            throw new Error((authCheck && authCheck.message) || 'Tài khoản Admin không khớp với Google Sheet.');
          }
          const res = await cloudFetchState(cfg);
          if (!res || res.ok === false) {
            throw new Error((res && res.message) || 'Không đọc được dữ liệu từ Google Sheets.');
          }
          persistSyncConfig(cfg);
          if (res.empty || !res.data) {
            appData.version = 0;
            await pushToCloud({ silent: true, force: true });
            setGasFeedback('Kết nối thành công! Đã đẩy dữ liệu hiện tại lên Google Sheet.');
          } else {
            const cloudVer = Number(res.version) || 1;
            const remoteData = normalizeData({ ...res.data, version: cloudVer, updatedAt: res.updatedAt || res.data.updatedAt });
            const hasLocalDirty = Boolean(lsGetJson(LS_LOCAL_DIRTY_KEY) || syncRuntime.pending);
            const remoteSig = computeDataSignature(remoteData);
            const localSig = computeDataSignature(appData);

            if (hasLocalDirty || (cloudVer === 1 && appData.transactions.length > 0 && localSig !== remoteSig)) {
              const merged = mergeFundData(appData, remoteData, cloudVer);
              appData = merged;
              if (computeDataSignature(merged) !== remoteSig) {
                syncRuntime.pending = true;
                persistDataLocally(appData, { markUpdated: false, scheduleCloud: false });
                renderApp();
                await pushToCloud({ silent: true });
                setGasFeedback(`Đã gộp dữ liệu và đẩy lên Google Sheets (v${appData.version}).`);
                return;
              }
            } else {
              appData = remoteData;
            }
            syncRuntime.status = 'synced';
            syncRuntime.pending = false;
            syncRuntime.lastSyncAt = new Date().toISOString();
            lsSetJson(LS_PENDING_KEY, false);
            lsSetJson(LS_LOCAL_DIRTY_KEY, false);
            idbSet('pendingSync', false);
            persistDataLocally(appData, { markUpdated: false, scheduleCloud: false });
            renderApp();
            showToast(`Đã kết nối Google Sheets (phiên bản v${cloudVer}).`, 'success');
          }
        } catch (err) {
          setGasFeedback(`Lỗi: ${err.message}`, true);
        }
      });

      const pullBtn = document.getElementById('admin-gas-pull-btn');
      if (pullBtn) {
        pullBtn.addEventListener('click', async () => {
          syncRuntime.pending = false;
          lsSetJson(LS_LOCAL_DIRTY_KEY, false);
          const ok = await pullFromCloud({ silent: false });
          if (ok) setGasFeedback(`Đã tải bản mới nhất (v${appData.version}).`);
        });
      }

      const pushBtn = document.getElementById('admin-gas-push-btn');
      if (pushBtn) {
        pushBtn.addEventListener('click', async () => {
          const ok = await pushToCloud({ silent: false, force: true });
          if (ok) setGasFeedback(`Đã đẩy dữ liệu lên Google Sheet (v${appData.version}).`);
        });
      }

      const discBtn = document.getElementById('admin-gas-disconnect-btn');
      if (discBtn) {
        discBtn.addEventListener('click', () => {
          persistSyncConfig(null);
          probeBuiltInCloudApi({ silent: true });
          renderApp();
          showToast('Đã ngắt kết nối Google Apps Script.', 'info');
        });
      }

      document.getElementById('admin-gen-public-link-btn').addEventListener('click', async () => {
        const url = document.getElementById('admin-gas-url').value.trim();
        const secret = document.getElementById('admin-gas-secret').value.trim();
        const cfg = normalizeSyncConfig({ provider: 'gas', gasUrl: url, secret }) || syncConfig;
        if (!cfg) {
          setGasFeedback('Hãy nhập URL Web App trước khi tạo link chia sẻ.', true);
          return;
        }
        const basePath = window.location.pathname.replace(/admin(?:\.html)?$/i, '');
        const shareUrl = `${window.location.origin}${basePath}#sync=${encodeSharePayload(cfg)}`;
        const preview = document.getElementById('admin-public-link-preview');
        preview.value = shareUrl;
        preview.classList.remove('hidden');
        preview.focus();
        preview.select();
        try {
          await navigator.clipboard.writeText(shareUrl);
          showToast('Đã tạo và sao chép link Trang công khai cho cả khối.', 'success');
        } catch (err) {
          showToast('Đã tạo link — hãy sao chép ở ô bên dưới.', 'info');
        }
      });

      document.getElementById('direct-sheet-import-btn').addEventListener('click', async () => {
        const sheetId = document.getElementById('direct-sheet-id').value.trim();
        const tabsRaw = document.getElementById('direct-sheet-tabs').value;
        const tabNames = tabsRaw.split(',').map(s => s.trim()).filter(Boolean);
        if (!sheetId || !tabNames.length) {
          setDirectFeedback('Vui lòng nhập Spreadsheet ID và ít nhất 1 tên tab.', true);
          return;
        }
        setDirectFeedback('Đang kéo dữ liệu trực tiếp từ Google Sheet...');
        try {
          const count = await importDirectlyFromPublicSheet(sheetId, tabNames);
          setDirectFeedback(`Đã nhập thành công ${count} giao dịch thật từ Google Sheet.`);
          showToast(`Đã cập nhật ${count} giao dịch từ Google Sheet.`, 'success');
        } catch (err) {
          setDirectFeedback(err.message, true);
        }
      });

      document.getElementById('admin-reload-snapshot-btn').addEventListener('click', () => {
        openConfirmModal({
          title: 'Nạp lại dữ liệu chuẩn từ Google Sheet',
          message: 'Khôi phục lại toàn bộ 95 giao dịch gốc từ Google Sheet Tiền quỹ phòng (2024 – 2026) và xóa các kế hoạch dự chi thử nghiệm (nếu có)?',
          confirmLabel: 'Nạp lại từ Google Sheet',
          danger: true,
          onConfirm: async () => {
            try {
              const res = await fetch(`./data/fund-data.json?t=${Date.now()}`);
              if (!res.ok) throw new Error('Không tải được data/fund-data.json');
              const parsed = await res.json();
              const prevVer = appData.version || 0;
              appData = normalizeData(parsed);
              appData.version = prevVer;
              persistDataLocally(appData);
              renderApp();
              showToast(`Đã nạp lại ${appData.transactions.length} giao dịch từ Google Sheet.`, 'success');
            } catch (err) {
              showToast(err.message, 'error');
            }
          }
        });
      });

      document.getElementById('admin-export-json-btn').addEventListener('click', exportJsonBackup);
      document.getElementById('admin-import-json-btn').addEventListener('click', () => {
        const inp = document.getElementById('json-import-input');
        inp.value = '';
        inp.click();
      });

      const attachBtn = document.getElementById('admin-attach-file-btn');
      if (attachBtn) {
        attachBtn.addEventListener('click', async () => {
          try {
            const handle = await window.showSaveFilePicker({
              suggestedName: 'quy-khoi-bao-hanh-bravo-backup.json',
              types: [{ description: 'JSON Backup', accept: { 'application/json': ['.json'] } }]
            });
            autoSaveFileHandle = handle;
            await writeLocalBackupFileIfAttached(appData);
            updateSyncStatusBar();
            showToast('Đã gắn file tự động lưu JSON trên máy tính.', 'success');
          } catch (err) {
            if (err && err.name !== 'AbortError') showToast('Không thể gắn file tự động lưu.', 'warning');
          }
        });
      }

      document.getElementById('admin-clear-all-btn').addEventListener('click', () => {
        openConfirmModal({
          title: 'Xóa toàn bộ dữ liệu sổ quỹ',
          message: 'CẢNH BÁO: Thao tác này sẽ xóa sạch toàn bộ giao dịch thu chi và kế hoạch dự chi về 0. Bạn có chắc chắn muốn thực hiện?',
          confirmLabel: 'Xóa trắng sổ quỹ',
          danger: true,
          onConfirm: () => {
            const prevVer = appData.version || 0;
            appData = createEmptyFundData();
            appData.version = prevVer;
            persistDataLocally(appData);
            renderApp();
            showToast('Đã xóa trắng toàn bộ dữ liệu sổ quỹ.', 'info');
          }
        });
      });

      document.getElementById('settings-logout-btn').addEventListener('click', logoutAdmin);

      document.getElementById('change-pass-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const curPass = document.getElementById('cp-current').value;
        const newPass = document.getElementById('cp-new').value;
        const confirmPass = document.getElementById('cp-confirm').value;
        const fb = document.getElementById('cp-feedback');

        const setFb = (msg, isErr = false) => {
          fb.textContent = msg;
          fb.className = `text-xs ${isErr ? 'text-error' : 'text-success'}`;
        };

        const curHash = hashAdminCredential(adminSession.username, curPass);
        if (curHash !== adminCred.passHash) {
          setFb('Mật khẩu hiện tại không đúng.', true);
          return;
        }
        if (newPass.length < 8) {
          setFb('Mật khẩu mới phải có ít nhất 8 ký tự.', true);
          return;
        }
        if (newPass !== confirmPass) {
          setFb('Mật khẩu xác nhận không khớp.', true);
          return;
        }

        const nextHash = hashAdminCredential(adminSession.username, newPass);
        const activeCfg = getActiveCloudConfig();
        if (activeCfg && navigator.onLine) {
          try {
            const res = await cloudPostState(activeCfg, {
              action: 'change_password',
              adminUser: adminSession.username,
              adminPassHash: curHash,
              newAdminPassHash: nextHash
            });
            if (!res || res.ok === false) {
              throw new Error((res && res.message) || `Không cập nhật được mật khẩu trên ${getCloudProviderLabel(activeCfg)}.`);
            }
          } catch (err) {
            setFb(`Lỗi đồng bộ mật khẩu: ${err.message}`, true);
            return;
          }
        }

        adminCred = { username: adminCred.username, passHash: nextHash };
        persistAdminCred(adminCred);
        adminSession = { ...adminSession, passHash: nextHash };
        if (adminSession.remember) {
          lsSetJson(LS_ADMIN_SESSION_KEY, adminSession);
          idbSet('adminSession', adminSession);
        } else {
          ssSetJson(SS_ADMIN_SESSION_KEY, adminSession);
        }

        document.getElementById('change-pass-form').reset();
        setFb('Đã đổi mật khẩu Admin thành công.');
        showToast('Đã cập nhật mật khẩu Admin mới.', 'success');
      });
    }
  }

  function bindShellEvents() {
    const addTxBtn = document.getElementById('header-add-tx-btn');
    if (addTxBtn) addTxBtn.addEventListener('click', () => openTransactionModal());

    const addPlanBtn = document.getElementById('header-add-plan-btn');
    if (addPlanBtn) addPlanBtn.addEventListener('click', () => openPlanModal());

    const logoutBtn = document.getElementById('header-logout-btn');
    if (logoutBtn) logoutBtn.addEventListener('click', logoutAdmin);

    const gotoAdminSync = document.getElementById('goto-admin-sync-btn');
    if (gotoAdminSync) {
      gotoAdminSync.addEventListener('click', () => {
        uiState.activeTab = 'admin';
        renderApp();
      });
    }

    const syncNowBtn = document.getElementById('sync-now-btn');
    if (syncNowBtn) {
      syncNowBtn.addEventListener('click', () => {
        if ((syncRuntime.pending || lsGetJson(LS_LOCAL_DIRTY_KEY)) && canEdit()) pushToCloud({ silent: false });
        else pullFromCloud({ silent: false });
      });
    }

    const publicRefreshBtn = document.getElementById('public-refresh-btn');
    if (publicRefreshBtn) {
      publicRefreshBtn.addEventListener('click', async () => {
        const activeCfg = getActiveCloudConfig();
        if (activeCfg) {
          await pullFromCloud({ silent: false });
          return;
        }
        const foundCloud = await probeBuiltInCloudApi({ silent: false });
        if (foundCloud) return;

        const lsData = lsGetJson(LS_DATA_KEY);
        const idbData = await idbGet('state');
        const lsTs = lsData ? (Date.parse(lsData.updatedAt || '') || 0) : 0;
        const idbTs = idbData ? (Date.parse(idbData.updatedAt || '') || 0) : 0;

        let newestLocal = null;
        let localTs = 0;
        if (idbData && idbTs > lsTs) {
          newestLocal = normalizeData(idbData);
          localTs = idbTs;
        } else if (lsData) {
          newestLocal = normalizeData(lsData);
          localTs = lsTs;
        }

        try {
          const res = await fetch(`./data/fund-data.json?t=${Date.now()}`);
          if (res.ok) {
            const snapshot = normalizeData(await res.json());
            const snapshotTs = Date.parse(snapshot.updatedAt || '') || 0;
            if (!newestLocal || newestLocal.transactions.length === 0 || snapshotTs > localTs) {
              appData = snapshot;
              persistDataLocally(appData, { markUpdated: false, scheduleCloud: false, broadcast: false });
              renderApp();
              showToast('Đã làm mới dữ liệu từ Google Sheet.', 'success');
              return;
            }
          }
        } catch (err) {
          // Offline or snapshot unavailable; keep newestLocal cleanly
        }

        if (newestLocal) {
          appData = newestLocal;
          lsSetJson(LS_DATA_KEY, appData);
          idbSet('state', appData);
          renderApp();
          showToast('Đã cập nhật dữ liệu mới nhất trên thiết bị này.', 'success');
        } else {
          showToast('Không tải được dữ liệu mới.', 'error');
        }
      });
    }

    const mainTabs = document.getElementById('main-tabs');
    if (mainTabs) {
      mainTabs.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-tab]');
        if (!btn) return;
        const tab = btn.getAttribute('data-tab');
        if (tab && tab !== uiState.activeTab) {
          uiState.activeTab = tab;
          renderApp();
        }
      });
    }

    const contentRoot = document.getElementById('tab-content-root');
    if (contentRoot) {
      contentRoot.addEventListener('click', (e) => {
        if (!canEdit()) return;
        const editTxBtn = e.target.closest('[data-edit-tx]');
        if (editTxBtn) { openTransactionModal({ txId: editTxBtn.getAttribute('data-edit-tx') }); return; }
        const delTxBtn = e.target.closest('[data-delete-tx]');
        if (delTxBtn) { deleteTransaction(delTxBtn.getAttribute('data-delete-tx')); return; }
        const recordPlanBtn = e.target.closest('[data-record-plan]');
        if (recordPlanBtn) { openTransactionModal({ prefillPlanId: recordPlanBtn.getAttribute('data-record-plan') }); return; }
        const editPlanBtn = e.target.closest('[data-edit-plan]');
        if (editPlanBtn) { openPlanModal(editPlanBtn.getAttribute('data-edit-plan')); return; }
        const delPlanBtn = e.target.closest('[data-delete-plan]');
        if (delPlanBtn) { deletePlan(delPlanBtn.getAttribute('data-delete-plan')); return; }
      });

      contentRoot.addEventListener('change', (e) => {
        if (!canEdit()) return;
        const quickStatusSel = e.target.closest('[data-quick-plan-status]');
        if (!quickStatusSel) return;
        const planId = quickStatusSel.getAttribute('data-quick-plan-status');
        const nextStatus = quickStatusSel.value;
        const plan = getPlanById(planId);
        if (plan && PLAN_STATUS_META[nextStatus]) {
          plan.status = nextStatus;
          plan.updatedAt = Date.now();
          persistDataLocally(appData);
          renderApp();
          showToast(`Đã chuyển trạng thái "${plan.title}" sang ${PLAN_STATUS_META[nextStatus].label}.`, 'info');
        }
      });
    }
  }

  function renderApp() {
    const appRoot = document.getElementById('app-root');
    if (!appRoot) return;

    if (IS_ADMIN && !adminSession) {
      appRoot.innerHTML = renderAdminLoginView();
      bindLoginEvents();
      return;
    }

    if (!canEdit() && uiState.activeTab === 'admin') {
      uiState.activeTab = 'overview';
    }

    appRoot.innerHTML = renderShellHtml();
    bindShellEvents();
    updateSyncStatusBar();

    const contentRoot = document.getElementById('tab-content-root');
    if (contentRoot) {
      if (uiState.activeTab === 'overview') contentRoot.innerHTML = renderOverviewTab();
      else if (uiState.activeTab === 'transactions') contentRoot.innerHTML = renderTransactionsTab();
      else if (uiState.activeTab === 'plans') contentRoot.innerHTML = renderPlansTab();
      else if (uiState.activeTab === 'reports') contentRoot.innerHTML = renderReportsTab();
      else if (uiState.activeTab === 'admin' && canEdit()) contentRoot.innerHTML = renderAdminSettingsTab();
    }

    bindTabEvents();
  }

  // Global Static Event Listeners
  const jsonInput = document.getElementById('json-import-input');
  if (jsonInput) {
    jsonInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleJsonImport(file);
    });
  }

  document.getElementById('modal-root').addEventListener('click', (e) => {
    if (e.target.id === 'modal-root') closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const modalRoot = document.getElementById('modal-root');
      if (modalRoot && modalRoot.classList.contains('open')) closeModal();
    }
  });

  function handleAppResumeOrSync() {
    refreshFromLocalStores({ forceOnSigChange: true });
    const activeCfg = getActiveCloudConfig();
    if (activeCfg) {
      if ((syncRuntime.pending || lsGetJson(LS_LOCAL_DIRTY_KEY)) && canEdit()) pushToCloud({ silent: true });
      else pullFromCloud({ silent: true });
    } else {
      updateSyncStatusBar();
      probeBuiltInCloudApi({ silent: true });
    }
  }

  window.addEventListener('online', handleAppResumeOrSync);
  window.addEventListener('offline', updateSyncStatusBar);
  window.addEventListener('focus', handleAppResumeOrSync);
  window.addEventListener('pageshow', handleAppResumeOrSync);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      handleAppResumeOrSync();
    }
  });

  window.addEventListener('storage', (e) => {
    if (e.key === LS_DATA_KEY) {
      refreshFromLocalStorageIfNewer({ forceOnSigChange: true });
    } else if (e.key === LS_SYNC_CONFIG_KEY) {
      syncConfig = normalizeSyncConfig(lsGetJson(LS_SYNC_CONFIG_KEY)) ||
        (DEFAULT_CLOUD_SYNC_URL ? normalizeSyncConfig({ provider: 'gas', gasUrl: DEFAULT_CLOUD_SYNC_URL, secret: '' }) : null);
      updateSyncStatusBar();
      const activeCfg = getActiveCloudConfig();
      if (activeCfg) pullFromCloud({ silent: true });
    }
  });

  if (fundChannel) {
    fundChannel.onmessage = (e) => {
      if (e && e.data && e.data.kind === 'data') {
        refreshFromLocalStorageIfNewer({ forceOnSigChange: true });
      } else if (e && e.data && e.data.kind === 'syncConfig') {
        syncConfig = normalizeSyncConfig(lsGetJson(LS_SYNC_CONFIG_KEY)) ||
          (DEFAULT_CLOUD_SYNC_URL ? normalizeSyncConfig({ provider: 'gas', gasUrl: DEFAULT_CLOUD_SYNC_URL, secret: '' }) : null);
        updateSyncStatusBar();
      }
    };
  }

  let pollTick = 0;
  setInterval(() => {
    pollTick++;
    if (document.visibilityState !== 'visible' || !navigator.onLine) return;
    const activeCfg = getActiveCloudConfig();
    if (!activeCfg) {
      if (pollTick % 3 === 0) probeBuiltInCloudApi({ silent: true });
      return;
    }
    if (activeCfg.provider === 'gas' && pollTick % 2 !== 0) return;
    if ((syncRuntime.pending || lsGetJson(LS_LOCAL_DIRTY_KEY)) && canEdit()) pushToCloud({ silent: true });
    else pullFromCloud({ silent: true });
  }, 10000);

  // Startup Hydration: Share Link -> IndexedDB Recovery -> Cloud API / Real Google Sheet Snapshot
  async function bootstrapApp() {
    renderApp();

    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().catch(() => {});
    }

    let importedShareCfg = null;
    if (window.location.hash && window.location.hash.startsWith('#sync=')) {
      try {
        const parsed = decodeSharePayload(window.location.hash.slice(6));
        importedShareCfg = normalizeSyncConfig(parsed);
        if (importedShareCfg) {
          persistSyncConfig(importedShareCfg);
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      } catch (err) {
        showToast('Link chia sẻ đồng bộ không hợp lệ.', 'warning');
      }
    }

    const idbCred = await idbGet('adminCred');
    if (!lsGetJson(LS_ADMIN_CRED_KEY) && idbCred && idbCred.username && idbCred.passHash) {
      adminCred = idbCred;
      lsSetJson(LS_ADMIN_CRED_KEY, adminCred);
    }

    if (IS_ADMIN && !adminSession) {
      const idbSess = validateAdminSessionObj(await idbGet('adminSession'), adminCred);
      if (idbSess) {
        adminSession = idbSess;
        lsSetJson(LS_ADMIN_SESSION_KEY, adminSession);
      }
    }

    const idbData = await idbGet('state');
    const idbSyncCfg = await idbGet('syncConfig');
    const idbPending = await idbGet('pendingSync');
    const idbLastSync = await idbGet('lastSyncAt');
    const lsData = lsGetJson(LS_DATA_KEY);

    if (!importedShareCfg && !syncConfig && idbSyncCfg) {
      persistSyncConfig(idbSyncCfg);
    } else if (!importedShareCfg && !syncConfig && !idbSyncCfg && DEFAULT_CLOUD_SYNC_URL) {
      persistSyncConfig({ provider: 'gas', gasUrl: DEFAULT_CLOUD_SYNC_URL, secret: '' });
    }
    if (idbPending && !syncRuntime.pending) {
      syncRuntime.pending = true;
      lsSetJson(LS_PENDING_KEY, true);
    }
    if (idbLastSync && !syncRuntime.lastSyncAt) {
      syncRuntime.lastSyncAt = idbLastSync;
    }

    if (!lsData && idbData) {
      appData = normalizeData(idbData);
      lsSetJson(LS_DATA_KEY, appData);
      syncRuntime.loadingInitial = false;
      renderApp();
    } else if (lsData && idbData) {
      const lsTs = Date.parse(lsData.updatedAt || '') || 0;
      const idbTs = Date.parse(idbData.updatedAt || '') || 0;
      if (idbTs > lsTs) {
        appData = normalizeData(idbData);
        lsSetJson(LS_DATA_KEY, appData);
      } else {
        appData = normalizeData(lsData);
        idbSet('state', appData);
      }
      syncRuntime.loadingInitial = false;
      renderApp();
    } else if (lsData && !idbData) {
      appData = normalizeData(lsData);
      idbSet('state', appData);
      syncRuntime.loadingInitial = false;
      renderApp();
    } else {
      // First load with no v3 data anywhere: load from Cloud API first, then fallback to real Google Sheet snapshot
      let loadedFromCloud = false;
      if (importedShareCfg || syncConfig) {
        syncRuntime.pending = false;
        loadedFromCloud = await pullFromCloud({ silent: true });
      } else {
        loadedFromCloud = await probeBuiltInCloudApi({ silent: true });
      }
      if (!loadedFromCloud || appData.transactions.length === 0) {
        try {
          const res = await fetch('./data/fund-data.json?v=20261216c');
          if (res.ok) {
            const snapshot = await res.json();
            appData = normalizeData(snapshot);
            persistDataLocally(appData, { markUpdated: false, scheduleCloud: false, broadcast: false });
          }
        } catch (err) {
          // Offline without snapshot stays cleanly empty (zero demo data)
        }
      }
      syncRuntime.loadingInitial = false;
      renderApp();
      if (importedShareCfg && loadedFromCloud) {
        showToast('Đã kết nối và đồng bộ dữ liệu Google Sheet của khối!', 'success');
      }
      return;
    }

    if (importedShareCfg) {
      syncRuntime.pending = false;
      lsSetJson(LS_PENDING_KEY, false);
      lsSetJson(LS_LOCAL_DIRTY_KEY, false);
      idbSet('pendingSync', false);
      const ok = await pullFromCloud({ silent: true });
      if (ok) showToast('Đã kết nối và đồng bộ dữ liệu Google Sheet của khối!', 'success');
    } else if (syncConfig) {
      if ((syncRuntime.pending || lsGetJson(LS_LOCAL_DIRTY_KEY)) && canEdit()) await pushToCloud({ silent: true });
      else await pullFromCloud({ silent: true });
    } else {
      await probeBuiltInCloudApi({ silent: true });
    }
  }

  bootstrapApp();
})();
