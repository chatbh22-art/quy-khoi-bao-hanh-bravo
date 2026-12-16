'use strict';

const fs = require('fs');
const path = require('path');

const DEFAULT_ADMIN_USER = 'Tiendtt';
const DEFAULT_ADMIN_HASH = '718475970b25cda138e7bfd430b28b38c12a9596176c83dcafb800fb5d669860';
const STATE_KEY = 'bravo_fund:state:v3';
const AUTH_KEY = 'bravo_fund:auth:v3';
const SUPABASE_STATE_ROW_ID = 'bravo_bh_fund_v1';
const SUPABASE_AUTH_ROW_ID = 'bravo_bh_auth_v1';

function sendJson(res, statusCode, body) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.end(JSON.stringify(body));
}

async function parseRequestBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      return req.body;
    }
    const rawStr = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body);
    return rawStr ? JSON.parse(rawStr) : {};
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const text = Buffer.concat(chunks).toString('utf8').trim();
  return text ? JSON.parse(text) : {};
}

function loadSeedSnapshot() {
  const candidates = [
    path.join(process.cwd(), 'data', 'fund-data.json'),
    path.join(__dirname, '..', 'data', 'fund-data.json')
  ];
  for (const seedPath of candidates) {
    try {
      if (fs.existsSync(seedPath)) {
        const parsed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
        const seedUpdatedAt = typeof parsed.updatedAt === 'string' && parsed.updatedAt ? parsed.updatedAt : new Date().toISOString();
        return sanitizeFundState(parsed, 1, seedUpdatedAt);
      }
    } catch (err) {}
  }
  return sanitizeFundState({
    fundName: 'Quỹ khối bảo hành Bravo',
    sourceSpreadsheetId: '1OxxI96ZBoqeqzt8EiXNgD2MAJ3al3W9qk8YYegD2TTE',
    sourceSpreadsheetName: 'Tiền quỹ phòng',
    transactions: [],
    plans: []
  }, 1, new Date().toISOString());
}

function sanitizeTransactions(list) {
  if (!Array.isArray(list)) return [];
  const nowMs = Date.now();
  return list
    .filter(t => t && typeof t === 'object' && (t.type === 'income' || t.type === 'expense'))
    .map((t, idx) => ({
      id: String(t.id || `tx-${nowMs}-${idx}`),
      type: t.type === 'income' ? 'income' : 'expense',
      date: typeof t.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.date) ? t.date : new Date().toISOString().slice(0, 10),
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
    }));
}

function sanitizePlans(list) {
  if (!Array.isArray(list)) return [];
  const nowMs = Date.now();
  const validStatuses = new Set(['planned', 'approved', 'in_progress', 'completed', 'cancelled']);
  const validPriorities = new Set(['high', 'medium', 'low']);
  return list
    .filter(p => p && typeof p === 'object')
    .map((p, idx) => ({
      id: String(p.id || `plan-${nowMs}-${idx}`),
      title: String(p.title || 'Kế hoạch dự chi'),
      category: String(p.category || 'Thuế / Chi khác'),
      targetDate: typeof p.targetDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.targetDate) ? p.targetDate : new Date().toISOString().slice(0, 10),
      plannedAmount: Math.max(0, Math.round(Number(p.plannedAmount) || 0)),
      status: validStatuses.has(p.status) ? p.status : 'planned',
      priority: validPriorities.has(p.priority) ? p.priority : 'medium',
      owner: String(p.owner || ''),
      note: String(p.note || ''),
      updatedAt: Number(p.updatedAt) || nowMs
    }));
}

function sanitizeFundState(raw, versionOverride, updatedAtOverride) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const ver = versionOverride !== undefined ? Number(versionOverride) : Math.max(0, Math.round(Number(src.version) || 0));
  const updatedAt = updatedAtOverride !== undefined
    ? String(updatedAtOverride)
    : (typeof src.updatedAt === 'string' && src.updatedAt ? src.updatedAt : new Date().toISOString());
  return {
    fundName: String(src.fundName || 'Quỹ khối bảo hành Bravo'),
    sourceSpreadsheetId: String(src.sourceSpreadsheetId || '1OxxI96ZBoqeqzt8EiXNgD2MAJ3al3W9qk8YYegD2TTE'),
    sourceSpreadsheetName: String(src.sourceSpreadsheetName || 'Tiền quỹ phòng'),
    version: ver,
    updatedAt,
    deletedTxIds: src.deletedTxIds && typeof src.deletedTxIds === 'object' ? src.deletedTxIds : {},
    deletedPlanIds: src.deletedPlanIds && typeof src.deletedPlanIds === 'object' ? src.deletedPlanIds : {},
    transactions: sanitizeTransactions(src.transactions),
    plans: sanitizePlans(src.plans)
  };
}

function createRedisProvider(restUrl, restToken) {
  const baseUrl = String(restUrl).replace(/\/+$/, '');
  async function redisCmd(cmdArray) {
    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${restToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(cmdArray)
    });
    if (!res.ok) {
      throw new Error(`Redis REST HTTP ${res.status}`);
    }
    const json = await res.json();
    if (json && json.error) {
      throw new Error(String(json.error));
    }
    return json ? json.result : null;
  }

  async function readKv(key) {
    const raw = await redisCmd(['GET', key]);
    if (raw === null || raw === undefined || raw === '') return null;
    if (typeof raw === 'string') return JSON.parse(raw);
    return raw;
  }

  async function writeKv(key, val) {
    await redisCmd(['SET', key, JSON.stringify(val)]);
  }

  return {
    name: 'upstash-redis',
    readState: () => readKv(STATE_KEY),
    writeState: (state) => writeKv(STATE_KEY, state),
    readAuth: () => readKv(AUTH_KEY),
    writeAuth: (auth) => writeKv(AUTH_KEY, auth)
  };
}

function createGitHubStoreProvider(token, repoFull, branch) {
  const baseApi = `https://api.github.com/repos/${repoFull}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
    'User-Agent': 'bravo-fund-vercel-api'
  };

  async function ensureBranch() {
    const refRes = await fetch(`${baseApi}/git/ref/heads/${encodeURIComponent(branch)}`, { headers });
    if (refRes.ok) return;
    if (refRes.status !== 404) {
      throw new Error(`GitHub branch check failed (HTTP ${refRes.status})`);
    }
    const repoRes = await fetch(baseApi, { headers });
    if (!repoRes.ok) throw new Error(`GitHub repo lookup failed (HTTP ${repoRes.status})`);
    const repoInfo = await repoRes.json();
    const defaultBranch = repoInfo.default_branch || 'main';
    const defRefRes = await fetch(`${baseApi}/git/ref/heads/${encodeURIComponent(defaultBranch)}`, { headers });
    if (!defRefRes.ok) throw new Error(`GitHub default branch lookup failed (HTTP ${defRefRes.status})`);
    const defRef = await defRefRes.json();
    const createRes = await fetch(`${baseApi}/git/refs`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: defRef.object.sha })
    });
    if (!createRes.ok && createRes.status !== 422) {
      throw new Error(`GitHub branch creation failed (HTTP ${createRes.status})`);
    }
  }

  async function readFile(filePath) {
    const res = await fetch(`${baseApi}/contents/${encodeURIComponent(filePath)}?ref=${encodeURIComponent(branch)}`, { headers });
    if (res.status === 404) return { data: null, sha: null };
    if (!res.ok) throw new Error(`GitHub read failed (HTTP ${res.status})`);
    const json = await res.json();
    const content = Buffer.from(String(json.content || '').replace(/\n/g, ''), 'base64').toString('utf8');
    return { data: content ? JSON.parse(content) : null, sha: json.sha };
  }

  async function writeFile(filePath, obj, message) {
    await ensureBranch();
    const existing = await readFile(filePath);
    const body = {
      message,
      branch,
      content: Buffer.from(JSON.stringify(obj, null, 2), 'utf8').toString('base64')
    };
    if (existing.sha) body.sha = existing.sha;
    const res = await fetch(`${baseApi}/contents/${encodeURIComponent(filePath)}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error(`GitHub write failed (HTTP ${res.status})`);
  }

  return {
    name: 'github-store',
    readState: async () => (await readFile('fund-state.json')).data,
    writeState: (state) => writeFile('fund-state.json', state, `sync: fund-state v${state.version}`),
    readAuth: async () => (await readFile('fund-auth.json')).data,
    writeAuth: (auth) => writeFile('fund-auth.json', auth, 'auth: update admin hash')
  };
}

function createSupabaseProvider(supabaseUrl, serviceKey) {
  const base = `${String(supabaseUrl).replace(/\/+$/, '')}/rest/v1/bravo_fund_state`;
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
    Prefer: 'resolution=merge-duplicates,return=representation'
  };

  async function readRow(id) {
    const res = await fetch(`${base}?id=eq.${encodeURIComponent(id)}&select=id,version,updated_at,payload`, { headers });
    if (!res.ok) throw new Error(`Supabase read failed (HTTP ${res.status})`);
    const rows = await res.json();
    if (!Array.isArray(rows) || !rows.length) return null;
    const row = rows[0];
    return row && row.payload ? { ...row.payload, version: row.version || (row.payload && row.payload.version) || 1, updatedAt: row.updated_at || (row.payload && row.payload.updatedAt) } : null;
  }

  async function writeRow(id, payloadObj, versionNum, updatedAtIso) {
    const res = await fetch(base, {
      method: 'POST',
      headers,
      body: JSON.stringify([{
        id,
        version: versionNum,
        updated_at: updatedAtIso,
        payload: payloadObj
      }])
    });
    if (!res.ok) throw new Error(`Supabase write failed (HTTP ${res.status})`);
  }

  return {
    name: 'supabase',
    readState: () => readRow(SUPABASE_STATE_ROW_ID),
    writeState: (state) => writeRow(SUPABASE_STATE_ROW_ID, state, state.version || 1, state.updatedAt || new Date().toISOString()),
    readAuth: () => readRow(SUPABASE_AUTH_ROW_ID),
    writeAuth: (auth) => writeRow(SUPABASE_AUTH_ROW_ID, auth, 1, new Date().toISOString())
  };
}

function detectStorageProvider() {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (redisUrl && redisToken) {
    return { kind: 'kv', impl: createRedisProvider(redisUrl, redisToken) };
  }
  if (process.env.GITHUB_SYNC_TOKEN) {
    const repo = process.env.GITHUB_SYNC_REPO || 'chatbh22-art/quy-khoi-bao-hanh-bravo-web';
    const branch = process.env.GITHUB_SYNC_BRANCH || 'fund-data-store';
    return { kind: 'kv', impl: createGitHubStoreProvider(process.env.GITHUB_SYNC_TOKEN, repo, branch) };
  }
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { kind: 'kv', impl: createSupabaseProvider(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY) };
  }
  if (process.env.GAS_SYNC_URL) {
    return { kind: 'gas-proxy', gasUrl: String(process.env.GAS_SYNC_URL).trim() };
  }
  return { kind: 'none' };
}

function verifyAuth(authRecord, adminUser, adminPassHash) {
  const expectedUser = ((authRecord && authRecord.adminUser) || process.env.BRAVO_ADMIN_USER || DEFAULT_ADMIN_USER).trim().toLowerCase();
  const expectedHash = ((authRecord && authRecord.adminPassHash) || process.env.BRAVO_ADMIN_HASH || DEFAULT_ADMIN_HASH).trim().toLowerCase();
  const inUser = String(adminUser || '').trim().toLowerCase();
  const inHash = String(adminPassHash || '').trim().toLowerCase();
  return Boolean(inUser && inHash && inUser === expectedUser && inHash === expectedHash);
}

async function handleGasProxy(req, res, gasUrl) {
  if (req.method === 'GET') {
    const url = new URL(gasUrl);
    url.searchParams.set('t', String(Date.now()));
    const upstream = await fetch(url.toString(), { method: 'GET', redirect: 'follow' });
    if (!upstream.ok) {
      sendJson(res, 502, { ok: false, configured: true, provider: 'gas-proxy', error: `GAS HTTP ${upstream.status}` });
      return;
    }
    const json = await upstream.json();
    sendJson(res, 200, { ...json, configured: true, provider: 'gas-proxy' });
    return;
  }

  if (req.method === 'POST') {
    const payload = await parseRequestBody(req);
    const upstream = await fetch(gasUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    if (!upstream.ok) {
      sendJson(res, 502, { ok: false, configured: true, provider: 'gas-proxy', error: `GAS HTTP ${upstream.status}` });
      return;
    }
    const json = await upstream.json();
    sendJson(res, json && json.error === 'WRONG_ADMIN_CREDENTIALS' ? 401 : 200, { ...json, configured: true, provider: 'gas-proxy' });
    return;
  }

  sendJson(res, 405, { ok: false, error: 'METHOD_NOT_ALLOWED' });
}

module.exports = async function handler(req, res) {
  try {
    const detected = detectStorageProvider();

    if (detected.kind === 'none') {
      if (req.method === 'GET') {
        sendJson(res, 200, { ok: true, configured: false, provider: 'none' });
        return;
      }
      if (req.method === 'POST') {
        sendJson(res, 503, {
          ok: false,
          configured: false,
          provider: 'none',
          error: 'CLOUD_NOT_CONFIGURED',
          message: 'Chưa gắn cơ sở dữ liệu đám mây trên Vercel.'
        });
        return;
      }
      sendJson(res, 405, { ok: false, error: 'METHOD_NOT_ALLOWED' });
      return;
    }

    if (detected.kind === 'gas-proxy') {
      await handleGasProxy(req, res, detected.gasUrl);
      return;
    }

    const store = detected.impl;

    if (req.method === 'GET') {
      let state = await store.readState();
      if (!state || typeof state !== 'object' || !Array.isArray(state.transactions)) {
        state = loadSeedSnapshot();
        await store.writeState(state);
      } else {
        state = sanitizeFundState(state);
      }
      sendJson(res, 200, {
        ok: true,
        configured: true,
        provider: store.name,
        empty: false,
        version: state.version || 1,
        updatedAt: state.updatedAt || new Date().toISOString(),
        data: state
      });
      return;
    }

    if (req.method === 'POST') {
      const payload = await parseRequestBody(req);
      const action = String((payload && payload.action) || 'write');
      const authRecord = await store.readAuth();

      if (!verifyAuth(authRecord, payload.adminUser, payload.adminPassHash)) {
        sendJson(res, 401, {
          ok: false,
          configured: true,
          provider: store.name,
          error: 'WRONG_ADMIN_CREDENTIALS',
          message: 'Sai tài khoản hoặc mật khẩu Admin.'
        });
        return;
      }

      if (action === 'verify_admin') {
        sendJson(res, 200, {
          ok: true,
          configured: true,
          provider: store.name,
          adminUser: (authRecord && authRecord.adminUser) || process.env.BRAVO_ADMIN_USER || DEFAULT_ADMIN_USER
        });
        return;
      }

      if (action === 'change_password') {
        const nextHash = String(payload.newAdminPassHash || '').trim().toLowerCase();
        if (!/^[a-f0-9]{64}$/.test(nextHash)) {
          sendJson(res, 400, {
            ok: false,
            configured: true,
            provider: store.name,
            error: 'INVALID_HASH',
            message: 'Mật khẩu mới không hợp lệ.'
          });
          return;
        }
        const adminUser = (authRecord && authRecord.adminUser) || process.env.BRAVO_ADMIN_USER || DEFAULT_ADMIN_USER;
        await store.writeAuth({ adminUser, adminPassHash: nextHash, updatedAt: new Date().toISOString() });
        sendJson(res, 200, {
          ok: true,
          configured: true,
          provider: store.name,
          message: 'Đã cập nhật mật khẩu Admin trên máy chủ.'
        });
        return;
      }

      const rawCurrent = await store.readState();
      const currentState = rawCurrent && typeof rawCurrent === 'object' ? sanitizeFundState(rawCurrent) : null;
      const currentVersion = currentState ? (Number(currentState.version) || 0) : 0;
      const baseVersion = Number(payload.baseVersion || 0);

      if (!payload.force && currentVersion > 0 && baseVersion !== currentVersion) {
        sendJson(res, 200, {
          ok: false,
          configured: true,
          provider: store.name,
          conflict: true,
          version: currentVersion,
          updatedAt: currentState.updatedAt || '',
          data: currentState
        });
        return;
      }

      const nextVersion = Math.max(currentVersion + 1, 2);
      const nowIso = new Date().toISOString();
      const nextState = sanitizeFundState(payload.data || {}, nextVersion, nowIso);
      await store.writeState(nextState);

      sendJson(res, 200, {
        ok: true,
        configured: true,
        provider: store.name,
        version: nextVersion,
        updatedAt: nowIso
      });
      return;
    }

    sendJson(res, 405, { ok: false, error: 'METHOD_NOT_ALLOWED' });
  } catch (err) {
    sendJson(res, 500, {
      ok: false,
      error: 'SERVER_ERROR',
      message: String((err && err.message) || err)
    });
  }
};
