const CONFIG = {
  owner: 'LucentNox',
  repo: 'hiakai',
  branch: 'main',
  redirectsPath: 'redirects.json',
  siteOrigin: 'https://hiakai.tw',
  passcodeSalt: 'hiakai:link-console:',
  passcodeHashHex: '2a3c1064a179e2f991a280f28cf3759796824cd2e9328af3a1158d0d7d5c9d87',
  expiryWarnDays: 14,
};

const STORAGE_KEYS = {
  unlocked: 'hiakai.linkConsole.unlocked',
  token: 'hiakai.linkConsole.token',
  tokenExpiresAt: 'hiakai.linkConsole.tokenExpiresAt',
};

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9_-]{0,62}[a-z0-9])?$/;

const RESERVED_SLUGS = new Set([
  'index',
  '404',
  'cname',
  'favicon',
  'robots',
  'sitemap',
  'scripts',
  'dist',
  'redirects',
]);

const state = {
  token: '',
  tokenExpiresAt: '',
  connected: false,
  occupiedMap: new Map(), // lowerSlug -> { name, type }
  redirects: [],
  redirectsSha: null,
  editingSlug: null, // original slug being edited, or null when creating
  pendingDeleteSlug: null,
  saving: false,
  deployPollTimer: null,
  searchQuery: '',
};

const el = {
  gateView: document.getElementById('gate-view'),
  passcodeForm: document.getElementById('passcode-form'),
  passcodeInput: document.getElementById('passcode-input'),
  passcodeError: document.getElementById('passcode-error'),
  togglePasscode: document.getElementById('toggle-passcode'),

  consoleView: document.getElementById('console-view'),
  consoleHeading: document.getElementById('console-heading'),
  deployStatus: document.getElementById('deploy-status'),
  deployStatusText: document.getElementById('deploy-status-text'),
  refreshBtn: document.getElementById('refresh-btn'),
  lockBtn: document.getElementById('lock-btn'),

  expiryBanner: document.getElementById('expiry-banner'),
  expiryBannerTitle: document.getElementById('expiry-banner-title'),
  expiryBannerText: document.getElementById('expiry-banner-text'),
  openTokenFromExpiry: document.getElementById('open-token-from-expiry'),

  authBanner: document.getElementById('auth-banner'),
  authBannerTitle: document.getElementById('auth-banner-title'),
  authBannerText: document.getElementById('auth-banner-text'),
  openTokenFromAuth: document.getElementById('open-token-from-auth'),

  flashBanner: document.getElementById('flash-banner'),
  flashBannerText: document.getElementById('flash-banner-text'),
  closeFlashBtn: document.getElementById('close-flash-btn'),

  tokenPanel: document.getElementById('token-panel'),
  tokenSummaryBadge: document.getElementById('token-summary-badge'),
  tokenForm: document.getElementById('token-form'),
  tokenInput: document.getElementById('token-input'),
  tokenError: document.getElementById('token-error'),
  toggleToken: document.getElementById('toggle-token'),
  tokenExpiryInput: document.getElementById('token-expiry-input'),
  preset90d: document.getElementById('preset-90d'),
  preset365d: document.getElementById('preset-365d'),
  saveTokenBtn: document.getElementById('save-token-btn'),
  clearTokenBtn: document.getElementById('clear-token-btn'),

  editorSection: document.getElementById('editor-section'),
  editorHeading: document.getElementById('editor-heading'),
  cancelEditBtn: document.getElementById('cancel-edit-btn'),
  redirectForm: document.getElementById('redirect-form'),
  slugInput: document.getElementById('slug-input'),
  slugStatus: document.getElementById('slug-status'),
  slugError: document.getElementById('slug-error'),
  urlInput: document.getElementById('url-input'),
  urlError: document.getElementById('url-error'),
  metaDetails: document.getElementById('meta-details'),
  titleInput: document.getElementById('title-input'),
  descInput: document.getElementById('desc-input'),
  submitRedirectBtn: document.getElementById('submit-redirect-btn'),

  redirectsCount: document.getElementById('redirects-count'),
  searchForm: document.getElementById('search-form'),
  searchInput: document.getElementById('search-input'),
  redirectsList: document.getElementById('redirects-list'),
  occupiedCount: document.getElementById('occupied-count'),
  occupiedChips: document.getElementById('occupied-chips'),

  deleteDialog: document.getElementById('delete-dialog'),
  deleteDialogDesc: document.getElementById('delete-dialog-desc'),
  announcer: document.getElementById('a11y-announcer'),
};

/* ---------- Crypto (SHA-256 with pure-JS fallback for non-secure contexts) ---------- */
function sha256Fallback(text) {
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  const bytes = new TextEncoder().encode(text);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const hash = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const k = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = hash;
    for (let i = 0; i < 64; i += 1) {
      const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + s1 + ch + k[i] + w[i]) >>> 0;
      const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (s0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    hash[0] = (hash[0] + a) >>> 0;
    hash[1] = (hash[1] + b) >>> 0;
    hash[2] = (hash[2] + c) >>> 0;
    hash[3] = (hash[3] + d) >>> 0;
    hash[4] = (hash[4] + e) >>> 0;
    hash[5] = (hash[5] + f) >>> 0;
    hash[6] = (hash[6] + g) >>> 0;
    hash[7] = (hash[7] + h) >>> 0;
  }

  return Array.from(hash, (v) => v.toString(16).padStart(8, '0')).join('');
}

async function sha256Hex(text) {
  if (globalThis.crypto?.subtle) {
    const data = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  return sha256Fallback(text);
}

/* ---------- UTF-8 Base64 helpers ---------- */
function decodeBase64Utf8(base64) {
  const clean = base64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function encodeBase64Utf8(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

/* ---------- Accessibility helpers ---------- */
let announceTimer;
function announce(message) {
  clearTimeout(announceTimer);
  el.announcer.textContent = '';
  announceTimer = setTimeout(() => {
    el.announcer.textContent = message;
  }, 150);
}

function setFieldError(input, errorEl, message) {
  const errorId = input.dataset.error;
  const ids = (input.getAttribute('aria-describedby') || '')
    .split(/\s+/)
    .filter((id) => id && id !== errorId);

  if (message) {
    errorEl.textContent = message;
    errorEl.hidden = false;
    input.setAttribute('aria-invalid', 'true');
    if (errorId) ids.push(errorId);
  } else {
    errorEl.textContent = '';
    errorEl.hidden = true;
    input.setAttribute('aria-invalid', 'false');
  }

  if (ids.length) input.setAttribute('aria-describedby', ids.join(' '));
  else input.removeAttribute('aria-describedby');
}

function wirePasswordToggle(button, input) {
  button.addEventListener('click', () => {
    const showing = input.type === 'text';
    input.type = showing ? 'password' : 'text';
    button.setAttribute('aria-pressed', String(!showing));
    button.textContent = showing ? '顯示' : '隱藏';
  });
}

/* ---------- Copy button (Invoker Commands + fallback + live status) ---------- */
const copyTimers = new WeakMap();
let lastCopyMessage = '';

function reportCopy(button, ok) {
  const tip = button.nextElementSibling;
  clearTimeout(copyTimers.get(button));
  button.removeAttribute('data-copied');
  button.removeAttribute('data-failed');
  let message = ok ? '已複製' : '複製失敗';
  if (message === lastCopyMessage) message += '\u00A0';
  lastCopyMessage = message;

  if (tip) tip.textContent = '';
  void button.offsetWidth;
  button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
  requestAnimationFrame(() => {
    if (tip) tip.textContent = message;
  });

  copyTimers.set(
    button,
    setTimeout(() => {
      button.removeAttribute('data-copied');
      button.removeAttribute('data-failed');
      if (tip) tip.textContent = '';
    }, 2000),
  );
}

async function copyTarget(button, target) {
  const text = target.matches('input, textarea') ? target.value : target.innerText.trim();
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    reportCopy(button, true);
  } catch {
    reportCopy(button, false);
  }
}

if ('CommandEvent' in window) {
  document.addEventListener(
    'command',
    (event) => {
      if (event.command === '--copy') {
        copyTarget(event.source, event.target);
      }
    },
    true,
  );
} else {
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented) return;
    const button = event.target.closest('button[command="--copy"]');
    if (!button) return;
    const target = document.getElementById(button.getAttribute('commandfor'));
    if (target) copyTarget(button, target);
  });
}

/* ---------- Dialog light-dismiss fallback for browsers without closedby ---------- */
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const isOutside = (event, dialog) => {
    const r = dialog.getBoundingClientRect();
    return event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom;
  };
  for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutside(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e, dialog)) dialog.close('');
    });
  }
}

/* ---------- Passcode gate ---------- */
async function handlePasscodeSubmit(event) {
  event.preventDefault();
  const value = el.passcodeInput.value.trim();
  if (!value) {
    setFieldError(el.passcodeInput, el.passcodeError, '請輸入管理密碼。');
    el.passcodeInput.focus();
    return;
  }

  const hash = await sha256Hex(CONFIG.passcodeSalt + value);
  if (hash !== CONFIG.passcodeHashHex) {
    setFieldError(el.passcodeInput, el.passcodeError, '密碼不正確，請重新輸入。');
    announce('密碼不正確，請重新輸入。');
    el.passcodeInput.select();
    el.passcodeInput.focus();
    return;
  }

  setFieldError(el.passcodeInput, el.passcodeError, '');
  el.passcodeInput.value = '';
  sessionStorage.setItem(STORAGE_KEYS.unlocked, '1');
  showConsole();
}

function showConsole() {
  el.gateView.hidden = true;
  el.consoleView.hidden = false;
  el.consoleHeading.focus();
  initConsole();
}

function lockConsole() {
  stopDeployPolling();
  sessionStorage.removeItem(STORAGE_KEYS.unlocked);
  el.consoleView.hidden = true;
  el.gateView.hidden = false;
  el.passcodeInput.value = '';
  setFieldError(el.passcodeInput, el.passcodeError, '');
  el.passcodeInput.focus();
}

/* ---------- GitHub API ---------- */
async function githubFetch(path, options = {}) {
  if (!state.token) {
    const err = new Error('尚未設定 GitHub Token。');
    err.status = 401;
    throw err;
  }

  const url = `https://api.github.com${path}`;
  const response = await fetch(url, {
    ...options,
    cache: 'no-store',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${state.token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });

  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    const err = new Error(data?.message || `GitHub API 錯誤 (${response.status})`);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

/* ---------- Alerts & Expiry ---------- */
function showFlash(message) {
  el.flashBannerText.textContent = message;
  el.flashBanner.hidden = false;
}

function hideFlash() {
  el.flashBanner.hidden = true;
}

function showAuthError(title, message) {
  el.authBannerTitle.textContent = title;
  el.authBannerText.textContent = message;
  el.authBanner.hidden = false;
}

function hideAuthError() {
  el.authBanner.hidden = true;
}

function updateExpiryBanner() {
  if (!state.token || !state.tokenExpiresAt) {
    el.expiryBanner.hidden = true;
    return;
  }

  const [year, month, day] = state.tokenExpiresAt.split('-').map(Number);
  if (!year || !month || !day) {
    el.expiryBanner.hidden = true;
    return;
  }

  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const expiryUtc = Date.UTC(year, month - 1, day);
  const diffDays = Math.ceil((expiryUtc - todayUtc) / 86400000);

  if (diffDays <= 0) {
    el.expiryBanner.className = 'banner banner-danger';
    el.expiryBannerTitle.textContent = 'GitHub Token 已到期';
    el.expiryBannerText.textContent = `記錄的到期日為 ${state.tokenExpiresAt}。若無法讀寫轉址，請立即前往 GitHub 重新產生並更新 Token。`;
    el.expiryBanner.hidden = false;
  } else if (diffDays <= CONFIG.expiryWarnDays) {
    el.expiryBanner.className = 'banner banner-warn';
    el.expiryBannerTitle.textContent = `GitHub Token 將於 ${diffDays} 天後到期`;
    el.expiryBannerText.textContent = `記錄的到期日為 ${state.tokenExpiresAt}，建議提前到 GitHub 產生新 Token 並更新設定。`;
    el.expiryBanner.hidden = false;
  } else {
    el.expiryBanner.hidden = true;
  }
}

function handleApiAuthError(err) {
  if (err.status === 401) {
    state.connected = false;
    updateTokenBadge();
    showAuthError(
      'GitHub Token 已過期或無效（HTTP 401）',
      '你的 Fine-grained Token 可能已過期、被撤銷或貼錯了。請前往 GitHub 重新產生 Token 並貼回下方連線設定。',
    );
    el.tokenPanel.open = true;
    return true;
  }
  if (err.status === 403) {
    showAuthError(
      'GitHub Token 權限不足（HTTP 403）',
      '請確認此 Token 已授權給 LucentNox/hiakai 倉庫，且開啟了「Contents: Read and write」權限。',
    );
    el.tokenPanel.open = true;
    return true;
  }
  return false;
}

function updateTokenBadge() {
  if (!state.token) {
    el.tokenSummaryBadge.textContent = '未設定';
    el.tokenSummaryBadge.className = 'badge badge-muted';
  } else if (state.connected) {
    el.tokenSummaryBadge.textContent = '已連線 ✓';
    el.tokenSummaryBadge.className = 'badge';
  } else {
    el.tokenSummaryBadge.textContent = '尚未驗證';
    el.tokenSummaryBadge.className = 'badge badge-muted';
  }
}

/* ---------- Deployment status ---------- */
function setDeployBadge(kind, text, href = `https://github.com/${CONFIG.owner}/${CONFIG.repo}/actions`) {
  el.deployStatus.className = `status-pill status-${kind}`;
  el.deployStatusText.textContent = text;
  el.deployStatus.href = href;
}

function stopDeployPolling() {
  if (state.deployPollTimer) {
    clearTimeout(state.deployPollTimer);
    state.deployPollTimer = null;
  }
}

function formatTimeShort(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatDateTime(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

async function fetchDeployStatus(scheduleNext = false) {
  stopDeployPolling();
  if (!state.token) {
    setDeployBadge('idle', '尚未連線');
    return;
  }

  try {
    const data = await githubFetch(
      `/repos/${CONFIG.owner}/${CONFIG.repo}/actions/runs?branch=${encodeURIComponent(CONFIG.branch)}&per_page=1`,
    );
    const run = data?.workflow_runs?.[0];
    if (!run) {
      setDeployBadge('idle', '尚未執行部署');
      return;
    }

    const runUrl = run.html_url || `https://github.com/${CONFIG.owner}/${CONFIG.repo}/actions`;
    if (run.status !== 'completed') {
      setDeployBadge('running', '部署中…', runUrl);
      if (scheduleNext) {
        state.deployPollTimer = setTimeout(() => fetchDeployStatus(true), 5000);
      }
      return;
    }

    const timeText = formatTimeShort(run.updated_at);
    if (run.conclusion === 'success') {
      setDeployBadge('ok', timeText ? `已上線 ✓ (${timeText})` : '已上線 ✓', runUrl);
    } else {
      setDeployBadge('fail', `部署失敗 (${run.conclusion || 'error'})`, runUrl);
    }
  } catch (err) {
    if (err.status === 403) {
      setDeployBadge('idle', '部署狀態未授權（可補勾 Actions 唯讀）');
      return;
    }
    if (err.status === 401) {
      setDeployBadge('fail', 'Token 已失效');
      return;
    }
    setDeployBadge('idle', '無法取得部署狀態');
  }
}

/* ---------- Sync repo contents & redirects.json ---------- */
async function syncFromGitHub({ quiet = false } = {}) {
  if (!state.token) {
    state.connected = false;
    updateTokenBadge();
    renderRedirects();
    renderOccupiedChips();
    return false;
  }

  el.refreshBtn.disabled = true;
  el.refreshBtn.textContent = '同步中…';
  hideAuthError();

  try {
    const rootItems = await githubFetch(
      `/repos/${CONFIG.owner}/${CONFIG.repo}/contents/?ref=${encodeURIComponent(CONFIG.branch)}`,
    );

    const occupied = new Map();
    if (Array.isArray(rootItems)) {
      for (const item of rootItems) {
        const lower = String(item.name || '').toLowerCase();
        if (!lower || lower === '.git') continue;
        occupied.set(lower, { name: item.name, type: item.type });
        if (item.type === 'file' && lower.endsWith('.html')) {
          const stem = lower.slice(0, -'.html'.length);
          if (stem && !occupied.has(stem)) {
            occupied.set(stem, { name: item.name, type: 'file' });
          }
        }
      }
    }
    state.occupiedMap = occupied;

    try {
      const fileData = await githubFetch(
        `/repos/${CONFIG.owner}/${CONFIG.repo}/contents/${CONFIG.redirectsPath}?ref=${encodeURIComponent(CONFIG.branch)}`,
      );
      state.redirectsSha = fileData.sha;
      const decoded = decodeBase64Utf8(fileData.content || '').replace(/^\uFEFF/, '');
      const parsed = JSON.parse(decoded);
      state.redirects = Array.isArray(parsed?.redirects) ? parsed.redirects : [];
    } catch (fileErr) {
      if (fileErr.status === 404) {
        state.redirectsSha = null;
        state.redirects = [];
      } else {
        throw fileErr;
      }
    }

    state.connected = true;
    updateTokenBadge();
    el.tokenPanel.open = false;
    updateExpiryBanner();
    renderOccupiedChips();
    renderRedirects();
    evaluateSlugLive();
    fetchDeployStatus(true);

    if (!quiet) {
      showFlash(`已與 ${CONFIG.owner}/${CONFIG.repo} 同步完成。`);
    }
    return true;
  } catch (err) {
    if (!handleApiAuthError(err)) {
      showAuthError('同步倉庫資料失敗', err.message || '請稍後再試或檢查網路連線。');
    }
    return false;
  } finally {
    el.refreshBtn.disabled = false;
    el.refreshBtn.textContent = '重新同步';
  }
}

/* ---------- Validation & Real-time Collision Check ---------- */
function normalizeSlug(raw) {
  return String(raw || '').trim().toLowerCase();
}

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function checkSlug(rawValue) {
  const slug = normalizeSlug(rawValue);
  if (!slug) {
    return { status: 'empty', slug, message: '' };
  }

  if (!SLUG_PATTERN.test(slug)) {
    return {
      status: 'invalid',
      slug,
      message: '名稱格式不合法：僅限小寫英數字、-、_（長度 1～64，且不可由 - 或 _ 開頭或結尾）。',
    };
  }

  if (RESERVED_SLUGS.has(slug)) {
    return {
      status: 'collision',
      slug,
      message: `此名稱不可用：「${slug}」為系統保留名稱。`,
    };
  }

  if (state.occupiedMap.has(slug)) {
    const hit = state.occupiedMap.get(slug);
    const kind = hit.type === 'dir' ? '同名子目錄' : '同名檔案';
    return {
      status: 'collision',
      slug,
      message: `此名稱不可用：根目錄已存在${kind}「${hit.name}」。`,
    };
  }

  const existing = state.redirects.find(
    (item) => normalizeSlug(item.slug) === slug && normalizeSlug(item.slug) !== normalizeSlug(state.editingSlug),
  );
  if (existing) {
    return {
      status: 'duplicate',
      slug,
      existing,
      message: `此短網址「${slug}」已存在（目前指向 ${existing.url}）。`,
    };
  }

  return {
    status: 'ok',
    slug,
    message: `名稱可用：${CONFIG.siteOrigin}/${slug}`,
  };
}

function evaluateSlugLive() {
  const result = checkSlug(el.slugInput.value);
  el.slugStatus.innerHTML = '';

  if (result.status === 'empty') {
    el.slugStatus.hidden = true;
    setFieldError(el.slugInput, el.slugError, '');
    return result;
  }

  if (result.status === 'ok') {
    el.slugStatus.className = 'slug-status is-ok';
    el.slugStatus.textContent = `✓ ${result.message}`;
    el.slugStatus.hidden = false;
    setFieldError(el.slugInput, el.slugError, '');
    return result;
  }

  if (result.status === 'duplicate') {
    el.slugStatus.className = 'slug-status is-warn';
    const textSpan = document.createElement('span');
    textSpan.textContent = `! ${result.message}`;
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-secondary btn-sm';
    editBtn.textContent = '改為編輯此筆';
    editBtn.addEventListener('click', () => startEditing(result.existing.slug));
    el.slugStatus.append(textSpan, editBtn);
    el.slugStatus.hidden = false;
    setFieldError(el.slugInput, el.slugError, '');
    return result;
  }

  // collision or invalid format
  el.slugStatus.className = 'slug-status is-error';
  el.slugStatus.textContent = `✕ ${result.message}`;
  el.slugStatus.hidden = false;
  setFieldError(el.slugInput, el.slugError, '');
  return result;
}

/* ---------- Commit redirects.json to GitHub ---------- */
async function commitRedirects(nextRedirects, commitMessage) {
  const sorted = [...nextRedirects].sort((a, b) => a.slug.localeCompare(b.slug));
  const payload = {
    version: 1,
    updatedAt: new Date().toISOString(),
    redirects: sorted,
  };
  const jsonText = `${JSON.stringify(payload, null, 2)}\n`;

  const body = {
    message: commitMessage,
    content: encodeBase64Utf8(jsonText),
    branch: CONFIG.branch,
  };
  if (state.redirectsSha) {
    body.sha = state.redirectsSha;
  }

  const res = await githubFetch(`/repos/${CONFIG.owner}/${CONFIG.repo}/contents/${CONFIG.redirectsPath}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });

  state.redirectsSha = res?.content?.sha || state.redirectsSha;
  state.redirects = sorted;
}

/* ---------- Form handlers ---------- */
async function handleRedirectSubmit(event) {
  event.preventDefault();
  if (state.saving) return;

  if (!state.token || !state.connected) {
    showAuthError('尚未連線到 GitHub', '請先在上方填入並儲存你的 GitHub Token，完成連線後即可新增或修改轉址。');
    el.tokenPanel.open = true;
    el.tokenInput.focus();
    return;
  }

  const slugCheck = evaluateSlugLive();
  if (slugCheck.status !== 'ok') {
    const msg = slugCheck.status === 'empty' ? '請輸入短網址名稱。' : slugCheck.message;
    setFieldError(el.slugInput, el.slugError, msg);
    announce(msg);
    el.slugInput.focus();
    return;
  }

  const targetUrl = el.urlInput.value.trim();
  if (!targetUrl || !isValidHttpUrl(targetUrl)) {
    const msg = '請輸入合法的目標網址（需以 https:// 或 http:// 開頭）。';
    setFieldError(el.urlInput, el.urlError, msg);
    announce(msg);
    el.urlInput.focus();
    return;
  }
  setFieldError(el.urlInput, el.urlError, '');

  const title = el.titleInput.value.trim();
  const description = el.descInput.value.trim();
  const nowIso = new Date().toISOString();

  state.saving = true;
  el.submitRedirectBtn.disabled = true;
  const originalLabel = el.submitRedirectBtn.textContent;
  el.submitRedirectBtn.textContent = '儲存並發佈中…';
  hideAuthError();
  hideFlash();

  try {
    let nextRedirects;
    let commitMessage;

    if (state.editingSlug) {
      const prev = state.redirects.find((r) => normalizeSlug(r.slug) === normalizeSlug(state.editingSlug));
      nextRedirects = state.redirects.filter((r) => normalizeSlug(r.slug) !== normalizeSlug(state.editingSlug));
      nextRedirects.push({
        slug: slugCheck.slug,
        url: targetUrl,
        ...(title ? { title } : {}),
        ...(description ? { description } : {}),
        createdAt: prev?.createdAt || nowIso,
        updatedAt: nowIso,
      });
      commitMessage =
        state.editingSlug === slugCheck.slug
          ? `redirect: update ${slugCheck.slug}`
          : `redirect: rename ${state.editingSlug} -> ${slugCheck.slug}`;
    } else {
      nextRedirects = [
        ...state.redirects,
        {
          slug: slugCheck.slug,
          url: targetUrl,
          ...(title ? { title } : {}),
          ...(description ? { description } : {}),
          createdAt: nowIso,
          updatedAt: nowIso,
        },
      ];
      commitMessage = `redirect: add ${slugCheck.slug}`;
    }

    await commitRedirects(nextRedirects, commitMessage);

    const savedSlug = slugCheck.slug;
    resetEditor();
    renderRedirects();
    showFlash(`已儲存「${CONFIG.siteOrigin}/${savedSlug}」！GitHub Actions 正在自動建置部署，約 30～60 秒後上線。`);
    setDeployBadge('running', '部署中…');
    // Delay slightly so GitHub registers the newly triggered Actions run
    stopDeployPolling();
    state.deployPollTimer = setTimeout(() => fetchDeployStatus(true), 3000);
  } catch (err) {
    if (err.status === 409) {
      showAuthError(
        '檔案版本衝突（HTTP 409）',
        '雲端的 redirects.json 剛被其他地方更新過，已幫你重新載入最新版本，請確認後再送出一次。',
      );
      await syncFromGitHub({ quiet: true });
    } else if (!handleApiAuthError(err)) {
      showAuthError('儲存失敗', err.message || '寫入 GitHub 時發生錯誤，請稍後再試。');
    }
  } finally {
    state.saving = false;
    el.submitRedirectBtn.disabled = false;
    el.submitRedirectBtn.textContent = state.editingSlug ? '儲存變更並發佈' : '新增並發佈';
    if (!state.editingSlug && originalLabel === '新增並發佈') {
      el.submitRedirectBtn.textContent = '新增並發佈';
    }
  }
}

function startEditing(slug) {
  const item = state.redirects.find((r) => normalizeSlug(r.slug) === normalizeSlug(slug));
  if (!item) return;

  state.editingSlug = item.slug;
  el.editorHeading.textContent = `編輯轉址：/${item.slug}`;
  el.cancelEditBtn.hidden = false;
  el.submitRedirectBtn.textContent = '儲存變更並發佈';

  el.slugInput.value = item.slug;
  el.urlInput.value = item.url;
  el.titleInput.value = item.title || '';
  el.descInput.value = item.description || '';
  el.metaDetails.open = Boolean(item.title || item.description);

  setFieldError(el.slugInput, el.slugError, '');
  setFieldError(el.urlInput, el.urlError, '');
  evaluateSlugLive();
  el.editorSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  el.urlInput.focus();
}

function resetEditor() {
  state.editingSlug = null;
  el.editorHeading.textContent = '新增轉址';
  el.cancelEditBtn.hidden = true;
  el.submitRedirectBtn.textContent = '新增並發佈';
  el.redirectForm.reset();
  el.metaDetails.open = false;
  el.slugStatus.hidden = true;
  setFieldError(el.slugInput, el.slugError, '');
  setFieldError(el.urlInput, el.urlError, '');
}

function requestDelete(slug) {
  const item = state.redirects.find((r) => normalizeSlug(r.slug) === normalizeSlug(slug));
  if (!item) return;
  state.pendingDeleteSlug = item.slug;
  el.deleteDialogDesc.textContent = `將移除「${CONFIG.siteOrigin}/${item.slug}」（原本指向 ${item.url}）。此操作會提交到 GitHub 並重新部署。`;
  el.deleteDialog.showModal();
}

async function performDelete(slug) {
  if (!slug || state.saving) return;
  state.saving = true;
  hideAuthError();
  hideFlash();

  try {
    const nextRedirects = state.redirects.filter((r) => normalizeSlug(r.slug) !== normalizeSlug(slug));
    await commitRedirects(nextRedirects, `redirect: remove ${slug}`);
    if (normalizeSlug(state.editingSlug) === normalizeSlug(slug)) {
      resetEditor();
    }
    renderRedirects();
    evaluateSlugLive();
    showFlash(`已刪除轉址「/${slug}」，正在重新部署更新。`);
    setDeployBadge('running', '部署中…');
    stopDeployPolling();
    state.deployPollTimer = setTimeout(() => fetchDeployStatus(true), 3000);
  } catch (err) {
    if (err.status === 409) {
      showAuthError('檔案版本衝突（HTTP 409）', '已重新載入最新清單，請再操作一次。');
      await syncFromGitHub({ quiet: true });
    } else if (!handleApiAuthError(err)) {
      showAuthError('刪除失敗', err.message || '寫入 GitHub 時發生錯誤。');
    }
  } finally {
    state.saving = false;
  }
}

/* ---------- Render list & occupied chips ---------- */
function renderOccupiedChips() {
  el.occupiedChips.innerHTML = '';
  const items = [];
  const seenNames = new Set();

  for (const [, info] of state.occupiedMap.entries()) {
    const key = info.name.toLowerCase();
    if (seenNames.has(key)) continue;
    seenNames.add(key);
    items.push(info);
  }
  for (const reserved of RESERVED_SLUGS) {
    if (!seenNames.has(reserved)) {
      seenNames.add(reserved);
      items.push({ name: reserved, type: 'reserved' });
    }
  }

  items.sort((a, b) => a.name.localeCompare(b.name));
  el.occupiedCount.textContent = String(items.length);

  for (const item of items) {
    const chip = document.createElement('span');
    chip.className = 'chip';
    const label = item.type === 'dir' ? '目錄' : item.type === 'file' ? '檔案' : '保留';
    chip.textContent = item.name;
    const typeSpan = document.createElement('span');
    typeSpan.className = 'chip-type';
    typeSpan.textContent = label;
    chip.append(' ', typeSpan);
    el.occupiedChips.append(chip);
  }
}

function renderRedirects() {
  el.redirectsCount.textContent = `${state.redirects.length} 筆`;
  el.redirectsList.innerHTML = '';

  if (!state.token) {
    const p = document.createElement('p');
    p.className = 'empty-state';
    p.textContent = '請先在上方設定 GitHub Token 並連線，即可檢視與管理轉址。';
    el.redirectsList.append(p);
    return;
  }

  const q = state.searchQuery.trim().toLowerCase();
  const filtered = state.redirects.filter((item) => {
    if (!q) return true;
    return (
      item.slug.toLowerCase().includes(q)
      || item.url.toLowerCase().includes(q)
      || (item.title || '').toLowerCase().includes(q)
      || (item.description || '').toLowerCase().includes(q)
    );
  });

  if (filtered.length === 0) {
    const p = document.createElement('p');
    p.className = 'empty-state';
    p.textContent = state.redirects.length === 0 ? '目前還沒有任何轉址，從上方表單建立第一筆吧！' : '找不到符合搜尋條件的轉址。';
    el.redirectsList.append(p);
    return;
  }

  filtered.forEach((item, index) => {
    const shortUrl = `${CONFIG.siteOrigin}/${item.slug}`;
    const linkId = `short-url-${index}`;

    const article = document.createElement('article');
    article.className = 'redirect-item';

    const top = document.createElement('div');
    top.className = 'redirect-item-top';

    const linkGroup = document.createElement('div');
    linkGroup.className = 'short-link-group';

    const link = document.createElement('a');
    link.id = linkId;
    link.className = 'short-link';
    link.href = shortUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = shortUrl;

    const copyWrap = document.createElement('span');
    copyWrap.className = 'copy';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn btn-secondary btn-sm copy-button';
    copyBtn.setAttribute('command', '--copy');
    copyBtn.setAttribute('commandfor', linkId);
    copyBtn.setAttribute('aria-label', `複製 ${shortUrl}`);
    copyBtn.textContent = '複製';

    const copyTip = document.createElement('span');
    copyTip.className = 'copy-tip';
    copyTip.setAttribute('role', 'status');

    copyWrap.append(copyBtn, copyTip);
    linkGroup.append(link, copyWrap);

    const actions = document.createElement('div');
    actions.className = 'redirect-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-ghost btn-sm';
    editBtn.textContent = '編輯';
    editBtn.addEventListener('click', () => startEditing(item.slug));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-danger-outline btn-sm';
    delBtn.textContent = '刪除';
    delBtn.addEventListener('click', () => requestDelete(item.slug));

    actions.append(editBtn, delBtn);
    top.append(linkGroup, actions);

    const targetP = document.createElement('p');
    targetP.className = 'redirect-target';
    targetP.textContent = `→ ${item.url}`;

    const meta = document.createElement('div');
    meta.className = 'redirect-meta';
    if (item.title) {
      const titleSpan = document.createElement('span');
      titleSpan.textContent = `標題：${item.title}`;
      meta.append(titleSpan);
    }
    if (item.description) {
      const descSpan = document.createElement('span');
      descSpan.textContent = `說明：${item.description}`;
      meta.append(descSpan);
    }
    if (item.updatedAt) {
      const timeSpan = document.createElement('span');
      timeSpan.textContent = `更新於 ${formatDateTime(item.updatedAt)}`;
      meta.append(timeSpan);
    }

    article.append(top, targetP);
    if (meta.childElementCount > 0) article.append(meta);
    el.redirectsList.append(article);
  });
}

/* ---------- Token settings handlers ---------- */
function formatDateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function handleTokenSubmit(event) {
  event.preventDefault();
  const token = el.tokenInput.value.trim();
  if (!token) {
    setFieldError(el.tokenInput, el.tokenError, '請貼上你的 GitHub Fine-grained Token。');
    el.tokenInput.focus();
    return;
  }
  setFieldError(el.tokenInput, el.tokenError, '');

  const expiry = el.tokenExpiryInput.value.trim();
  state.token = token;
  state.tokenExpiresAt = expiry;
  localStorage.setItem(STORAGE_KEYS.token, token);
  if (expiry) localStorage.setItem(STORAGE_KEYS.tokenExpiresAt, expiry);
  else localStorage.removeItem(STORAGE_KEYS.tokenExpiresAt);

  updateExpiryBanner();
  el.saveTokenBtn.disabled = true;
  el.saveTokenBtn.textContent = '連線驗證中…';
  try {
    await syncFromGitHub();
  } finally {
    el.saveTokenBtn.disabled = false;
    el.saveTokenBtn.textContent = '儲存並連線';
  }
}

function handleClearToken() {
  stopDeployPolling();
  state.token = '';
  state.tokenExpiresAt = '';
  state.connected = false;
  state.redirects = [];
  state.redirectsSha = null;
  state.occupiedMap = new Map();
  localStorage.removeItem(STORAGE_KEYS.token);
  localStorage.removeItem(STORAGE_KEYS.tokenExpiresAt);
  el.tokenInput.value = '';
  el.tokenExpiryInput.value = '';
  setFieldError(el.tokenInput, el.tokenError, '');
  hideAuthError();
  hideFlash();
  updateExpiryBanner();
  updateTokenBadge();
  setDeployBadge('idle', '尚未連線');
  resetEditor();
  renderRedirects();
  renderOccupiedChips();
  el.tokenPanel.open = true;
  showFlash('已清除本機儲存的 Token。');
}

/* ---------- Init ---------- */
let consoleInitialized = false;
function initConsole() {
  if (!consoleInitialized) {
    consoleInitialized = true;

    wirePasswordToggle(el.toggleToken, el.tokenInput);
    el.tokenForm.addEventListener('submit', handleTokenSubmit);
    el.clearTokenBtn.addEventListener('click', handleClearToken);
    el.preset90d.addEventListener('click', () => {
      el.tokenExpiryInput.value = formatDateOffset(90);
    });
    el.preset365d.addEventListener('click', () => {
      el.tokenExpiryInput.value = formatDateOffset(365);
    });

    el.openTokenFromExpiry.addEventListener('click', () => {
      el.tokenPanel.open = true;
      el.tokenInput.focus();
    });
    el.openTokenFromAuth.addEventListener('click', () => {
      el.tokenPanel.open = true;
      el.tokenInput.focus();
    });
    el.closeFlashBtn.addEventListener('click', hideFlash);
    el.refreshBtn.addEventListener('click', () => syncFromGitHub());
    el.lockBtn.addEventListener('click', lockConsole);

    el.redirectForm.addEventListener('submit', handleRedirectSubmit);
    el.cancelEditBtn.addEventListener('click', resetEditor);
    el.slugInput.addEventListener('input', () => {
      evaluateSlugLive();
    });
    el.slugInput.addEventListener('blur', () => {
      const normalized = normalizeSlug(el.slugInput.value);
      if (normalized && normalized !== el.slugInput.value) {
        el.slugInput.value = normalized;
        evaluateSlugLive();
      }
    });
    el.urlInput.addEventListener('input', () => {
      if (el.urlInput.getAttribute('aria-invalid') === 'true' && isValidHttpUrl(el.urlInput.value.trim())) {
        setFieldError(el.urlInput, el.urlError, '');
      }
    });
    el.urlInput.addEventListener('blur', () => {
      const val = el.urlInput.value.trim();
      if (val && !isValidHttpUrl(val)) {
        setFieldError(el.urlInput, el.urlError, '請輸入合法的目標網址（需以 https:// 或 http:// 開頭）。');
      }
    });

    el.searchForm.addEventListener('submit', (e) => e.preventDefault());
    el.searchInput.addEventListener('input', () => {
      state.searchQuery = el.searchInput.value;
      renderRedirects();
    });

    el.deleteDialog.addEventListener('close', () => {
      const choice = el.deleteDialog.returnValue;
      el.deleteDialog.returnValue = '';
      const slug = state.pendingDeleteSlug;
      state.pendingDeleteSlug = null;
      if (choice === 'delete' && slug) {
        performDelete(slug);
      }
    });
  }

  state.token = localStorage.getItem(STORAGE_KEYS.token) || '';
  state.tokenExpiresAt = localStorage.getItem(STORAGE_KEYS.tokenExpiresAt) || '';
  el.tokenInput.value = state.token;
  el.tokenExpiryInput.value = state.tokenExpiresAt;
  updateTokenBadge();
  updateExpiryBanner();

  if (state.token) {
    el.tokenPanel.open = false;
    syncFromGitHub({ quiet: true });
  } else {
    el.tokenPanel.open = true;
    renderRedirects();
    renderOccupiedChips();
  }
}

/* ---------- Boot ---------- */
wirePasswordToggle(el.togglePasscode, el.passcodeInput);
el.passcodeForm.addEventListener('submit', handlePasscodeSubmit);
el.passcodeInput.addEventListener('input', () => {
  if (el.passcodeInput.getAttribute('aria-invalid') === 'true') {
    setFieldError(el.passcodeInput, el.passcodeError, '');
  }
});

if (sessionStorage.getItem(STORAGE_KEYS.unlocked) === '1') {
  showConsole();
} else {
  el.passcodeInput.focus();
}
