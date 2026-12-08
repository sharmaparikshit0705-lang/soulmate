/* =========================================================
   SoulMate AI — frontend
   Vanilla JS, no build step. Talks to the API in /server.
   ========================================================= */

const DEFAULT_NATIVE_SERVERS = ['http://172.21.10.24:4000', 'http://10.0.2.2:4000'];

function isNativeApp() {
  return Boolean(
    window.Capacitor?.isNativePlatform?.() ||
    location.protocol === 'capacitor:' ||
    location.protocol === 'file:'
  );
}

function getServerOrigin() {
  const saved = (localStorage.getItem('sm_server_url') || '').trim().replace(/\/$/, '');
  if (saved) return saved;
  if (isNativeApp()) return DEFAULT_NATIVE_SERVERS[0];
  return '';
}

function getApiBase() {
  const origin = getServerOrigin();
  return origin ? `${origin}/api` : '/api';
}

let deferredInstallPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  const btn = document.getElementById('btn-install');
  if (btn) btn.style.display = 'flex';
});

async function installPwaApp() {
  if (!deferredInstallPrompt) {
    toast('Use your browser menu → Add to Home Screen to install');
    return;
  }
  deferredInstallPrompt.prompt();
  const choice = await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  const btn = document.getElementById('btn-install');
  if (btn) btn.style.display = 'none';
  if (choice?.outcome === 'accepted') toast('SoulMate AI installed!');
}

function configureServerUrl() {
  const current = getServerOrigin() || location.origin;
  const next = prompt(
    'Backend server URL (e.g. http://172.21.10.24:4000 or leave empty for default):',
    current
  );
  if (next === null) return;
  const cleaned = next.trim().replace(/\/$/, '');
  if (!cleaned) {
    localStorage.removeItem('sm_server_url');
    toast('Using default server');
  } else {
    localStorage.setItem('sm_server_url', cleaned);
    toast(`Server set to ${cleaned}`);
  }
}

async function detectNativeServer() {
  if (!isNativeApp() || localStorage.getItem('sm_server_url')) return;
  for (const candidate of DEFAULT_NATIVE_SERVERS) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 1800);
      const res = await fetch(`${candidate}/api/health`, { signal: ctrl.signal });
      clearTimeout(t);
      if (res.ok) {
        localStorage.setItem('sm_server_url', candidate);
        return;
      }
    } catch { /* try next */ }
  }
}

const LANGUAGES = {
  en: 'English', hi: 'हिन्दी', ta: 'தமிழ்', te: 'తెలుగు', kn: 'ಕನ್ನಡ',
  ml: 'മലയാളം', mr: 'मराठी', bn: 'বাংলা', gu: 'ગુજરાતી', pa: 'ਪੰਜਾਬੀ', ur: 'اردو',
};

const TABS = [
  { id: 'chat', label: 'Talk', icon: 'chat' },
  { id: 'chill', label: 'Chill', icon: 'game' },
  { id: 'mood', label: 'Mood', icon: 'mood' },
  { id: 'care', label: 'Care', icon: 'care' },
  { id: 'profile', label: 'Profile', icon: 'profile' },
];

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  chat: '<path d="M21 12a8 8 0 0 1-8 8H7l-4 3V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8z"/>',
  game: '<rect x="2" y="6" width="20" height="12" rx="6"/><path d="M7 12h4"/><path d="M9 10v4"/><circle cx="15.5" cy="11" r="1" fill="currentColor" stroke="none"/><circle cx="17.5" cy="13" r="1" fill="currentColor" stroke="none"/>',
  reel: '<rect x="3" y="3" width="18" height="18" rx="4"/><polygon points="10 8 16 12 10 16 10 8" fill="currentColor" stroke="none"/>',
  mood: '<path d="M3 17l5-6 4 4 4-7 5 5"/><path d="M3 21h18"/>',
  care: '<path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z"/>',
  profile: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><path d="M12 19v3"/><path d="M8 22h8"/>',
  micOff: '<line x1="2" y1="2" x2="22" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 10"/><path d="M5 10a7 7 0 0 0 11 5.74"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><path d="M12 19v3"/><path d="M8 22h8"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  phoneOff: '<path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="23" y1="1" x2="1" y2="23"/>',
  volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  volumeOff: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>',
  play: '<polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
  captions: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 12h4"/><path d="M13 12h4"/><path d="M7 15h6"/>',
  screen: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>',
  camera: '<path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
};

const SPEECH_LOCALES = {
  en: 'en-IN', hi: 'hi-IN', ta: 'ta-IN', te: 'te-IN', kn: 'kn-IN',
  ml: 'ml-IN', mr: 'mr-IN', bn: 'bn-IN', gu: 'gu-IN', pa: 'pa-IN', ur: 'ur-PK',
};

const state = {
  token: localStorage.getItem('sm_token') || null,
  user: null,
  view: 'chat',
  selectedDoctor: null,
  selectedSlot: null,
  selectedMode: 'Video',
  bookingConsent: false,
  chatBusy: false,
  matchResults: null,
  matchQuery: { concern: '', budget: '' },
};

/* ---------------- api ---------------- */

async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(getApiBase() + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try { json = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    const err = new Error(json?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = json?.error;
    throw err;
  }
  return json;
}

/* ---------------- helpers ---------------- */

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = (name, size = 15) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;

function toast(msg, ms = 2400) {
  let el = $('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);background:rgba(12,22,24,.97);border:1px solid rgba(255,255,255,.17);color:#EAF7F5;padding:11px 20px;border-radius:13px;font-size:13px;z-index:140;transition:.25s;box-shadow:0 18px 50px rgba(0,0,0,.55)';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.style.opacity = '1';
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.style.opacity = '0'; }, ms);
}

function showModal(title, htmlBody) {
  closeModal();
  const backdrop = document.createElement('div');
  backdrop.id = 'app-modal';
  backdrop.className = 'modal-backdrop';
  backdrop.onclick = (e) => { if (e.target === backdrop) closeModal(); };
  backdrop.innerHTML = `
    <div class="modal-card">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">
        <h2 style="font-size:18px;font-weight:600">${esc(title)}</h2>
        <button class="btn sm" onclick="closeModal()">Close</button>
      </div>
      <div>${htmlBody}</div>
    </div>`;
  document.body.appendChild(backdrop);
}

function closeModal() {
  $('app-modal')?.remove();
}

function fmtDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
function fmtTime(iso) {
  return new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

const MOOD_LABELS = { 5: 'Great', 4: 'Good', 3: 'Okay', 2: 'Low', 1: 'Rough' };

function faceSVG(score) {
  const mouths = { 5: 'M8 19 Q14 26 20 19', 4: 'M8 20.5 Q14 24.5 20 20.5', 3: 'M8 22 L20 22', 2: 'M8 24 Q14 19 20 24', 1: 'M8 25 Q14 18 20 25' };
  return `<svg width="24" height="24" viewBox="0 0 28 28" fill="none"><circle cx="10" cy="11" r="1.7" fill="currentColor"/><circle cx="18" cy="11" r="1.7" fill="currentColor"/><path d="${mouths[score]}" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
}
function faceRow(fn, current) {
  return [5, 4, 3, 2, 1].map((v) =>
    `<button class="face${current === v ? ' on' : ''}" onclick="${fn}(${v})" title="${MOOD_LABELS[v]}">${faceSVG(v)}<small>${MOOD_LABELS[v]}</small></button>`).join('');
}

/* gauge: half-circle arc, drawn as static SVG */
function gaugeSVG(pct, w = 170) {
  const cx = 90, cy = 96, r = 70, L = Math.PI * r;
  const on = Math.max(0, Math.min(100, pct || 0)) / 100;
  const path = `M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}`;
  const gid = 'gg-' + Math.random().toString(36).slice(2, 7);
  return `<svg width="${w}" height="${w * 0.62}" viewBox="0 0 180 112">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#4ADE80"/><stop offset="55%" stop-color="#A3E635"/><stop offset="100%" stop-color="#22D3EE"/>
    </linearGradient></defs>
    <path d="${path}" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="12" stroke-linecap="round"/>
    <path d="${path}" fill="none" stroke="url(#${gid})" stroke-width="20" stroke-linecap="round"
          stroke-dasharray="${(L * on).toFixed(1)} ${L.toFixed(1)}" opacity=".16"/>
    <path d="${path}" fill="none" stroke="url(#${gid})" stroke-width="12" stroke-linecap="round"
          stroke-dasharray="${(L * on).toFixed(1)} ${L.toFixed(1)}"/>
  </svg>`;
}

/* area chart from daily series OR recent individual check-in entries */
function areaChart(series, colour = '#22D3EE', max = 5, entries = []) {
  let pts = series.filter((p) => p.score != null).map((p) => ({ score: p.score, label: fmtDate(p.date) }));
  let caption = 'Daily average';
  if (pts.length < 2 && entries.length >= 2) {
    pts = entries.slice(0, 14).reverse().map((e) => ({ score: e.score, label: fmtTime(e.at) }));
    caption = 'Recent check-ins';
  } else if (pts.length === 0 && entries.length === 1) {
    pts = [{ score: entries[0].score, label: fmtTime(entries[0].at) }];
  }
  if (!pts.length) return '<div class="empty">Tap a mood face to start your chart.</div>';

  const W = 620, H = 200, padL = 34, padR = 16, padT = 18, padB = 26;
  const n = pts.length;
  const x = (i) => n === 1 ? (padL + W - padR) / 2 : padL + (i / (n - 1)) * (W - padL - padR);
  const y = (v) => padT + (1 - v / max) * (H - padT - padB);
  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) =>
    `<line x1="${padL}" y1="${y(f * max).toFixed(1)}" x2="${W - padR}" y2="${y(f * max).toFixed(1)}" stroke="rgba(255,255,255,.06)" stroke-width="1" stroke-dasharray="2 5"/>`).join('');
  const yLabels = [1, 3, 5].map((v) =>
    `<text x="10" y="${(y(v) + 4).toFixed(1)}" fill="#69807D" font-size="10" font-family="inherit">${v}</text>`).join('');

  const line = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.score).toFixed(1)}`).join(' ');
  const area = `${x(0).toFixed(1)},${H - padB} ${line} ${x(n - 1).toFixed(1)},${H - padB}`;
  const dots = pts.map((p, i) => {
    const last = i === n - 1;
    return (last ? `<circle cx="${x(i).toFixed(1)}" cy="${y(p.score).toFixed(1)}" r="13" fill="${colour}" opacity=".18"/>` : '') +
      `<circle cx="${x(i).toFixed(1)}" cy="${y(p.score).toFixed(1)}" r="${last ? 5.5 : 3.5}" fill="${colour}"${last ? ' stroke="rgba(255,255,255,.9)" stroke-width="2"' : ''}><title>${esc(p.label)}: ${p.score}/5</title></circle>`;
  }).join('');
  const gid = 'ag-' + Math.random().toString(36).slice(2, 7);

  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:auto">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${colour}" stop-opacity=".32"/><stop offset="100%" stop-color="${colour}" stop-opacity="0"/>
    </linearGradient></defs>
    ${grid}${yLabels}
    ${n >= 2 ? `<polygon points="${area}" fill="url(#${gid})"/><polyline points="${line}" fill="none" stroke="${colour}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
    ${dots}
  </svg>
  <div class="muted" style="text-align:right;margin-top:4px;font-size:11px">${caption}${n === 1 ? ' · add one more check-in to draw your trend line' : ''}</div>`;
}

/* ---------------- routing ---------------- */

function go(view) {
  state.view = view;
  render();
}

async function render() {
  if (!state.user) { showAuth(); return; }
  $('screen-auth').classList.remove('on');
  $('screen-app').classList.add('on');
  renderNav();

  const isPsy = state.user?.role === 'psychiatrist';
  if (isPsy && ['home', 'mood', 'care', 'doctor', 'booking'].includes(state.view)) {
    state.view = 'portal';
    renderNav();
  }

  if (state.view !== 'mood' && camEmo.active && camEmo.mode === 'mood') {
    stopCameraEmotion(false);
  }

  const view = $('view');
  view.innerHTML = '<div class="empty">Loading…</div>';
  try {
    switch (state.view) {
      case 'home': stopPopGame(); view.innerHTML = await viewHome(); break;
      case 'chat': stopPopGame(); view.innerHTML = await viewChat(); afterChat(); break;
      case 'chill': view.innerHTML = await viewChill(); afterChill(); break;
      case 'mood': stopPopGame(); view.innerHTML = await viewMood(); afterMood(); break;
      case 'care': stopPopGame(); view.innerHTML = await viewCare(); break;
      case 'doctor': stopPopGame(); view.innerHTML = await viewDoctor(); break;
      case 'booking': stopPopGame(); view.innerHTML = await viewBooking(); break;
      case 'profile': stopPopGame(); view.innerHTML = await viewProfile(); break;
      case 'settings': stopPopGame(); view.innerHTML = await viewSettings(); break;
      case 'portal': stopPopGame(); view.innerHTML = await viewPortal(); break;
      case 'shared': stopPopGame(); view.innerHTML = await viewSharedPatients(); break;
      case 'admin': stopPopGame(); view.innerHTML = await viewAdmin(); break;
      default: stopPopGame(); view.innerHTML = isPsy ? await viewPortal() : (await viewChat()); if (!isPsy) afterChat();
    }
  } catch (err) {
    if (err.status === 401) { logout(); return; }
    view.innerHTML = `<div class="empty">${esc(err.message)}</div>`;
  }
}

function renderNav() {
  const isPsy = state.user?.role === 'psychiatrist';
  let tabs;
  if (isPsy) {
    // Psychiatrist session: only Portal, Talk, Chill, Profile (no Mood or Care)
    tabs = [
      { id: 'portal', label: 'Portal', icon: 'care' },
      { id: 'chat', label: 'Talk', icon: 'chat' },
      { id: 'chill', label: 'Chill', icon: 'game' },
      { id: 'profile', label: 'Profile', icon: 'profile' },
    ];
  } else {
    tabs = [...TABS];
    if (state.user?.role === 'admin') tabs.push({ id: 'admin', label: 'Admin', icon: 'profile' });
  }

  $('nav-tabs').innerHTML = tabs.map((t) =>
    `<button class="tab${state.view === t.id ? ' on' : ''}" onclick="go('${t.id}')">${icon(t.icon)}${t.label}</button>`).join('');
  const bnav = $('bottom-nav');
  if (bnav) {
    bnav.innerHTML = tabs.slice(0, 5).map((t) =>
      `<button class="bnav-btn${state.view === t.id ? ' on' : ''}" onclick="go('${t.id}')">${icon(t.icon, 20)}<span>${t.label}</span></button>`).join('');
  }

  const actBtn = $('nav-activity');
  if (actBtn) {
    actBtn.style.display = isPsy ? 'none' : 'flex';
    actBtn.classList.toggle('on', state.view === 'home');
  }
  const sharedBtn = $('nav-psy-shared');
  if (sharedBtn) {
    sharedBtn.style.display = isPsy ? 'flex' : 'none';
    sharedBtn.classList.toggle('on', state.view === 'shared');
  }
  const langBtn = $('nav-psy-lang');
  if (langBtn) {
    langBtn.style.display = isPsy ? 'flex' : 'none';
  }
  $('nav-settings')?.classList.toggle('on', state.view === 'settings');
  $('nav-avatar').textContent = (state.user?.name || '?').charAt(0).toUpperCase();
}

function showAuth() {
  $('screen-app').classList.remove('on');
  $('screen-auth').classList.add('on');
}

/* ---------------- auth ---------------- */

const psyDocs = { cert: null, id: null };

function landingView(user) {
  if (user?.role === 'psychiatrist') return 'portal';
  if (user?.role === 'admin') return 'admin';
  return 'chat';
}

function authTab(which) {
  $('tab-login')?.classList.toggle('on', which === 'login');
  $('tab-register')?.classList.toggle('on', which === 'register');
  $('tab-psy')?.classList.toggle('on', which === 'psy');
  if ($('form-login')) $('form-login').style.display = which === 'login' ? 'block' : 'none';
  if ($('form-register')) $('form-register').style.display = which === 'register' ? 'block' : 'none';
  if ($('form-psy')) $('form-psy').style.display = which === 'psy' ? 'block' : 'none';
  if ($('login-err')) $('login-err').textContent = '';
  if ($('reg-err')) $('reg-err').textContent = '';
  if ($('psy-err')) $('psy-err').textContent = '';
}

function compressImageFile(file, maxW = 1000) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!file.type.startsWith('image/')) {
        resolve({ file: file.name, dataUrl });
        return;
      }
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve({ file: file.name, dataUrl: canvas.toDataURL('image/jpeg', 0.78) });
      };
      img.onerror = () => resolve({ file: file.name, dataUrl });
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

async function previewPsyDoc(kind, input) {
  const file = input?.files?.[0];
  const prev = $(kind === 'cert' ? 'psy-cert-prev' : 'psy-id-prev');
  if (!file) {
    psyDocs[kind] = null;
    if (prev) prev.innerHTML = '';
    return;
  }
  try {
    const doc = await compressImageFile(file);
    psyDocs[kind] = {
      type: kind === 'cert' ? 'Medical Degree / Registration Certificate' : 'Government ID',
      file: doc.file,
      dataUrl: doc.dataUrl,
    };
    if (prev) {
      prev.innerHTML = `<img src="${doc.dataUrl}" alt="${esc(doc.file)}"><div class="muted" style="margin-top:4px">✓ ${esc(doc.file)} ready</div>`;
    }
  } catch {
    toast('Could not load that image — try a JPG or PNG photo');
  }
}

async function doLogin(e) {
  e.preventDefault();
  const phone = $('login-phone').value.trim();
  const password = $('login-password').value;
  $('login-err').textContent = '';
  try {
    const { token, user } = await api('/auth/login', { method: 'POST', body: { phone, password } });
    state.token = token;
    state.user = user;
    localStorage.setItem('sm_token', token);
    go(landingView(user));
  } catch (err) {
    $('login-err').textContent = err.message;
  }
}

async function doRegister(e) {
  e.preventDefault();
  $('reg-err').textContent = '';
  try {
    const { token, user } = await api('/auth/register', {
      method: 'POST',
      body: {
        name: $('reg-name').value.trim(),
        phone: $('reg-phone').value.trim(),
        password: $('reg-password').value,
        lang: $('reg-lang').value,
        gender: $('reg-gender').value,
      },
    });
    state.token = token;
    state.user = user;
    localStorage.setItem('sm_token', token);
    go('chat');
  } catch (err) {
    $('reg-err').textContent = err.message;
  }
}

async function doRegisterPsychiatrist(e) {
  e.preventDefault();
  const errEl = $('psy-err');
  const btn = $('psy-submit-btn');
  errEl.textContent = '';

  if (!psyDocs.cert) {
    errEl.textContent = 'Please upload your Medical Degree / Registration Certificate photo.';
    return;
  }
  if (!psyDocs.id) {
    errEl.textContent = 'Please upload your Government ID photo.';
    return;
  }

  if (btn) { btn.disabled = true; btn.textContent = 'Submitting for verification…'; }
  try {
    const { token, user } = await api('/auth/register-psychiatrist', {
      method: 'POST',
      body: {
        name: $('psy-name').value.trim(),
        phone: $('psy-phone').value.trim(),
        password: $('psy-password').value,
        degree: $('psy-degree').value.trim(),
        reg: $('psy-reg').value.trim(),
        exp: Number($('psy-exp').value || 0),
        fee: Number($('psy-fee').value || 700),
        langs: $('psy-langs').value.trim(),
        specs: $('psy-specs').value.trim(),
        mode: $('psy-mode').value,
        clinic: $('psy-clinic').value.trim(),
        about: $('psy-about').value.trim(),
        documents: [psyDocs.cert, psyDocs.id],
      },
    });
    state.token = token;
    state.user = user;
    localStorage.setItem('sm_token', token);
    psyDocs.cert = null;
    psyDocs.id = null;
    toast('Account created! Submitted for Admin verification.');
    go('portal');
  } catch (err) {
    errEl.textContent = err.message;
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Submit for Verification & Sign Up'; }
  }
}

function logout() {
  state.token = null;
  state.user = null;
  localStorage.removeItem('sm_token');
  showAuth();
}

/* ---------------- home ---------------- */

async function viewHome() {
  const tz = new Date().getTimezoneOffset();
  const [mood, chat, mem] = await Promise.all([
    api(`/mood?days=14&tzOffset=${tz}`),
    api('/chat/history?limit=50'),
    api('/memory'),
  ]);

  const avg = mood.stats.avg;
  const score = avg ? Math.round(Math.min(96, avg * 20 + (mood.stats.trend === 'up' ? 6 : 0))) : null;
  const userMessages = chat.messages.filter((m) => m.role === 'user');
  const last = userMessages[userMessages.length - 1];
  const sleepMentions = userMessages.filter((m) => /\b(sleep|tired|late night|awake|insomnia|neend|raat)\b/i.test(m.content)).length;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return `
  <div class="pagehead">
    <div>
      <h1>${esc(greeting)}, ${esc(state.user.name)}</h1>
      <div class="sub">Track, understand and improve your emotional balance</div>
    </div>
    <div class="actions">
      <button class="act primary" onclick="go('chat')">${icon('chat', 14)} Start talking</button>
      <button class="act" onclick="openLiveCall()">${icon('phone', 14)} Live Call with SoulMate</button>
      <button class="act" onclick="go('care')">${icon('care', 14)} Find care</button>
    </div>
  </div>

  <div class="grid">
    <div class="row">
      <section class="card c24">
        <div class="ch"><span class="ico">${icon('home', 14)}</span><span>Today's Overview</span></div>
        <div class="stats">
          <div class="stat"><span class="si">${icon('mood', 13)}</span><div><div class="k">Mood</div><div class="v">${avg ? avg.toFixed(1) + '/5' : '—'}</div></div></div>
          <div class="stat"><span class="si">${icon('chat', 13)}</span><div><div class="k">Messages</div><div class="v">${userMessages.length}</div></div></div>
          <div class="stat"><span class="si">${icon('mood', 13)}</span><div><div class="k">Sleep notes</div><div class="v">${sleepMentions}</div></div></div>
          <div class="stat"><span class="si">${icon('profile', 13)}</span><div><div class="k">Memories</div><div class="v">${mem.memories.length}</div></div></div>
        </div>
        <div style="margin-top:16px">
          <div class="muted" style="margin-bottom:8px">How are you right now?</div>
          <div class="face-row">${faceRow('quickMood', mood.stats.latestScore)}</div>
        </div>
      </section>

      <section class="card c26">
        <div class="ch"><span class="ico">${icon('care', 14)}</span><span>Wellness Score</span></div>
        <div class="gauge">
          ${gaugeSVG(score ?? 0, 180)}
          <div class="val" style="margin-top:-52px">${score != null ? `${score}<small>%</small>` : '—'}</div>
          <div class="tag">${score == null ? 'No check-ins yet' : score >= 70 ? 'High Score' : score >= 45 ? 'Moderate' : 'Needs care'}</div>
        </div>
      </section>

      <section class="card c48">
        <div class="ch"><span class="ico">${icon('mood', 14)}</span><span>Mood over time</span>
          <span class="spacer"></span><span class="mini">Last 14 days</span></div>
        <div class="chart">${areaChart(mood.series, '#22D3EE', 5, mood.entries || [])}</div>
      </section>
    </div>

    <div class="row">
      <section class="card c56">
        <div class="ch"><span class="ico">${icon('chat', 14)}</span><span>Continue the conversation</span></div>
        <div style="padding:6px 0">
          <p class="p">${last ? 'Last time you said: “' + esc(last.content.slice(0, 110)) + (last.content.length > 110 ? '…' : '') + '”' : 'I am here whenever you want to talk.'}</p>
          <button class="btn primary wide" style="margin-top:16px" onclick="go('chat')">Open chat</button>
        </div>
      </section>

      <div class="c42 stack">
        <section class="card">
          <div class="ch"><span class="ico">${icon('mood', 14)}</span><span>This week</span></div>
          <div class="bar-row"><span class="cap">Average mood</span><span class="big">${avg ? avg.toFixed(1) : '—'}</span></div>
          <div class="bar-track"><div class="bar-fill" style="width:${avg ? (avg / 5) * 100 : 0}%"></div></div>
          <div class="muted" style="margin-top:10px">Trend: ${mood.stats.trend} · ${mood.stats.count} check-ins</div>
        </section>

        <section class="card">
          <div class="ch"><span class="ico">${icon('care', 14)}</span><span>Suggestions</span></div>
          <div class="sug" onclick="openChill('games')"><span class="si">${icon('game', 14)}</span><div><div class="t">Play a game with SoulMate</div><div class="d">Quick 2-minute distraction when your mind feels heavy.</div></div></div>
          <div class="sug" onclick="openChill('watch')"><span class="si">${icon('reel', 14)}</span><div><div class="t">Watch Reels & Shorts together</div><div class="d">Watch funny clips or paste any Reel — SoulMate reacts with you.</div></div></div>
          <div class="sug" onclick="go('care')"><span class="si">${icon('care', 14)}</span><div><div class="t">Talk to a psychiatrist</div><div class="d">Verified, in your language.</div></div></div>
        </section>
      </div>
    </div>
  </div>`;
}

async function quickMood(score) {
  try {
    const noteEl = $('mood-note');
    const note = noteEl ? noteEl.value.trim() : '';
    await api('/mood', { method: 'POST', body: { score, note } });
    toast(`Mood saved (${MOOD_LABELS[score]} ${score}/5)`);
    render();
  } catch (err) { toast(err.message); }
}

/* ---------------- chat ---------------- */

let chatCache = [];

const CHAT_GREETINGS = {
  en: (n) => `Hey ${n}! How's your day going so far? 😊`,
  hi: (n) => `Heyy ${n}! Kahaan the? Kya chal raha hai aajkal? 😊`,
  ta: (n) => `Heyy ${n}! Eppadi irukka? Innaiku day eppadi poguthu? 😊`,
  te: (n) => `Heyy ${n}! Ela unnav? Eeroju ela gadichindi? 😊`,
  kn: (n) => `Heyy ${n}! Hegiddiya? Ivattu dina hegittu? 😊`,
  ml: (n) => `Heyy ${n}! Sugamalle? Innathe divasam engane undayirunnu? 😊`,
  mr: (n) => `Heyy ${n}! Kasa aahes? Aajcha divas kasa gela? 😊`,
  bn: (n) => `Heyy ${n}! Kemon acho? Aajker din ta kemon katlo? 😊`,
  gu: (n) => `Heyy ${n}! Kem cho? Aajno divas kevo rahyo? 😊`,
  pa: (n) => `Sat Sri Akal ${n}! Ki haal chaal ne? Ajj da din kiven chal reha? 😊`,
  ur: (n) => `Assalam-o-Alaikum ${n}! Kaise hain aap? Aaj ka din kaisa guzra? 😊`,
};

async function viewChat() {
  const { messages } = await api('/chat/history?limit=80');
  chatCache = messages;
  const firstName = esc((state.user?.name || '').split(/\s+/)[0] || 'there');
  const greetFn = CHAT_GREETINGS[state.user?.lang] || CHAT_GREETINGS.en;
  const greeting = greetFn(firstName);
  const voiceOn = state.user?.voice !== false;
  const vg = getVoiceGender();
  return `
    <div class="chat-shell">
      <div class="pagehead" style="margin-bottom:10px">
        <div>
          <h1 style="display:flex;align-items:center;gap:10px">Talk <span class="presence" id="chat-presence"><i class="dot"></i>online</span></h1>
          <div class="sub"><span id="chat-lang-label">${LANGUAGES[state.user.lang] || 'English'}</span> · ${state.user.plan === 'plus' ? 'SoulMate+' : 'Free'} · Google Gemini</div>
        </div>
        <div class="actions" style="align-items:center;flex-wrap:wrap">
          <button class="act primary" onclick="openLiveCall()">${icon('phone', 14)} Live Call with SoulMate</button>
          <button class="act" id="btn-voice-toggle" onclick="toggleAutoVoice()" title="Auto-speak replies">${icon(voiceOn ? 'volume' : 'volumeOff', 14)} ${voiceOn ? 'Voice On' : 'Voice Off'}</button>
          <div class="voice-seg" role="group" aria-label="SoulMate voice gender" title="Choose Female or Male voice">
            <button type="button" data-vg="female" class="${vg === 'female' ? 'on' : ''}" onclick="setVoiceGender('female', { preview: true })">👩 Female</button>
            <button type="button" data-vg="male" class="${vg === 'male' ? 'on' : ''}" onclick="setVoiceGender('male', { preview: true })">👨 Male</button>
          </div>
          <select class="act" id="chat-lang" aria-label="Chat language" onchange="switchChatLang(this.value)" style="padding:9px 14px;background:rgba(12,24,26,.9);color:var(--ink)">
            ${Object.entries(LANGUAGES).map(([k, v]) => `<option value="${k}" ${state.user.lang === k ? 'selected' : ''}>${v}</option>`).join('')}
          </select>
          <button class="act" onclick="clearChat()">Clear</button>
        </div>
      </div>
      <div class="chat-feed" id="chat-feed">
        ${messages.length ? messages.map(renderMessage).join('')
          : renderAiBubble(greeting)}
      </div>
      <div class="composer">
        <button class="mic-btn" id="btn-mic" onclick="toggleVoiceNote()" title="Tap to speak a voice message">${icon('mic', 18)}</button>
        <input id="chat-input" placeholder="type or tap mic to speak…" onkeydown="if(event.key==='Enter')sendChat()">
        <button onclick="sendChat()" title="Send">→</button>
      </div>
    </div>`;
}

async function switchChatLang(lang) {
  try {
    const { user } = await api('/auth/me', { method: 'PATCH', body: { lang } });
    state.user = user;
    const lbl = $('chat-lang-label');
    if (lbl) lbl.textContent = LANGUAGES[lang] || lang;
    toast(`Language switched to ${LANGUAGES[lang] || lang}`);
  } catch (err) { toast(err.message); }
}

async function toggleAutoVoice() {
  const next = state.user?.voice === false;
  try {
    const { user } = await api('/auth/me', { method: 'PATCH', body: { voice: next } });
    state.user = user;
    const btn = $('btn-voice-toggle');
    if (btn) btn.innerHTML = `${icon(next ? 'volume' : 'volumeOff', 14)} ${next ? 'Voice On' : 'Voice Off'}`;
    if (!next) stopSpeaking();
    toast(next ? 'Voice replies enabled' : 'Voice replies muted');
  } catch (err) { toast(err.message); }
}

async function clearChat() {
  if (!confirm('Clear your chat history?')) return;
  try {
    await api('/chat/history', { method: 'DELETE' });
    toast('Chat cleared');
    render();
  } catch (err) { toast(err.message); }
}

function splitBubbles(text) {
  return String(text || '')
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function fmtDur(sec) {
  const s = Math.max(1, Math.round(Number(sec) || 1));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function waveBarsHTML(seed = 7) {
  const heights = [35, 65, 90, 50, 80, 45, 95, 60, 40, 85, 70, 50, 90, 45, 75, 55, 40, 65];
  return `<span class="voice-bars">${heights.map((h, i) =>
    `<i style="height:${((h + seed * (i + 3)) % 70) + 25}%"></i>`).join('')}</span>`;
}

function renderAiBubble(text) {
  const encoded = encodeURIComponent(text);
  return `<div class="msg-wrap ai">
    <div class="msg ai">${esc(text)}</div>
    <button class="msg-speak" onclick="speakEncoded('${encoded}')" title="Listen">${icon('volume', 13)}</button>
  </div>`;
}

function renderUserBubble(m) {
  if (m.kind === 'call') {
    return `<div class="msg call-pill">
      <span class="call-ico">${icon('phone', 15)}</span>
      <div><div style="font-size:13.5px;font-weight:600">Live Call with SoulMate</div>
      <div class="muted">${esc(m.durationSec ? fmtDur(m.durationSec) : m.content)} · Powered by Google</div></div>
    </div>`;
  }
  if (m.kind === 'voice') {
    const encoded = encodeURIComponent(m.content || '');
    return `<div class="msg user">
      <div class="voice-note">
        <button class="voice-play" onclick="speakEncoded('${encoded}')" title="Play voice note">${icon('play', 14)}</button>
        ${waveBarsHTML((m.durationSec || 5) * 3)}
        <span class="voice-dur">${fmtDur(m.durationSec || 3)}</span>
      </div>
      ${m.content && m.content !== '[Voice note]' ? `<div class="voice-cap">${esc(m.content)}</div>` : ''}
    </div>`;
  }
  return `<div class="msg user">${esc(m.content)}</div>`;
}

function renderMessage(m) {
  if (m.role === 'user') return renderUserBubble(m);
  const parts = splitBubbles(m.content);
  return parts.map((p) => renderAiBubble(p)).join('');
}

function afterChat() {
  const feed = $('chat-feed');
  if (feed) feed.scrollTop = feed.scrollHeight;
  const input = $('chat-input');
  if (input) setTimeout(() => input.focus(), 60);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------------- speech synthesis & voice notes ---------------- */

const hasNativeVoice = () => Boolean(window.SoulMateNative && typeof window.SoulMateNative.isAvailable === 'function' && window.SoulMateNative.isAvailable());
const isMobileUA = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');

let nativeTtsCallback = null;
let ttsSafetyTimer = null;
let nativeSpeechMode = null; // 'live' | 'note' | null

window.__nativeTtsDone = () => {
  clearTimeout(ttsSafetyTimer);
  const cb = nativeTtsCallback;
  nativeTtsCallback = null;
  if (cb) cb();
};

window.__nativeSpeechReady = () => {
  if (nativeSpeechMode === 'live' && liveCall.open && !liveCall.muted) {
    setLivePhase('listening', 'Listening — speak naturally');
  }
};

window.__nativeSpeechRms = (rms) => {
  liveCall.nativeRms = Math.max(0, Math.min(1, Number(rms) || 0));
};

window.__nativeSpeechPartial = (text) => {
  const clean = String(text || '').trim();
  if (!clean) return;
  if (nativeSpeechMode === 'live' && liveCall.open) {
    const subEl = $('live-sub');
    if (subEl) subEl.textContent = `“${clean}”`;
  } else if (nativeSpeechMode === 'note' && voiceRec.active) {
    voiceRec.transcript = clean;
    const input = $('chat-input');
    if (input) input.value = clean;
  }
};

window.__nativeSpeechResult = (text) => {
  const mode = nativeSpeechMode;
  nativeSpeechMode = null;
  liveCall.nativeRms = 0;
  const spoken = String(text || '').trim();

  if (mode === 'live') {
    if (!liveCall.open || liveCall.muted) return;
    if (spoken) {
      handleLiveUserTurn(spoken);
    } else if (!liveCall.busy) {
      setTimeout(() => { if (liveCall.open && !liveCall.muted && !liveCall.busy) startLiveListening(); }, 350);
    }
  } else if (mode === 'note') {
    if (spoken) voiceRec.transcript = spoken;
    finishNativeVoiceNote(true);
  }
};

window.__nativeSpeechError = (code) => {
  const mode = nativeSpeechMode;
  nativeSpeechMode = null;
  liveCall.nativeRms = 0;

  if (mode === 'live') {
    if (!liveCall.open || liveCall.muted || liveCall.busy) return;
    if (code === 'not-allowed') {
      liveCall.micAvailable = false;
      setLivePhase('muted', 'Mic permission denied — enable Microphone in App Settings or type below');
      return;
    }
    if (code === 'unavailable') {
      liveCall.micAvailable = false;
      setLivePhase('listening', 'Google Speech service not found — type below to talk live');
      return;
    }
    if (code === 'no-match' || code === 'timeout' || code === 'busy') {
      setTimeout(() => { if (liveCall.open && !liveCall.muted && !liveCall.busy) startLiveListening(); }, 450);
      return;
    }
    setLivePhase('listening', 'Tap the orb to speak again');
  } else if (mode === 'note') {
    if (voiceRec.transcript && (code === 'no-match' || code === 'timeout')) {
      finishNativeVoiceNote(true);
    } else {
      finishNativeVoiceNote(false);
      if (code === 'not-allowed') toast('Please allow Microphone permission in Android Settings');
      else if (code === 'unavailable') toast('Google Speech service unavailable on this device');
      else if (code !== 'no-match' && code !== 'timeout') toast('Could not hear clearly — tap mic to try again');
    }
  }
};

function cleanSpeechText(text) {
  return String(text || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
    .replace(/\n+/g, '. ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function stopSpeaking() {
  clearTimeout(ttsSafetyTimer);
  nativeTtsCallback = null;
  if (hasNativeVoice()) {
    try { window.SoulMateNative.stopSpeaking(); } catch {}
  }
  if (window.speechSynthesis) {
    try { window.speechSynthesis.cancel(); } catch {}
  }
}

const MALE_VOICE_RE = /\bmale\b|\bman\b|ravi|prabhat|madhur|valluvar|mohan|kiran|arjun|hemant|rishi|david|mark|george|daniel|james|alex|guy|andrew|ryan|brian|christopher|eric|roger|steffan|william|liam|thomas|oliver|aaron|fred|sam|google uk english male|en-in-x-end|en-in-x-ene|hi-in-x-hid|hi-in-x-hie/i;
const FEMALE_VOICE_RE = /\bfemale\b|\bwoman\b|heera|swara|neerja|kalpana|pallavi|shruti|kavya|ananya|aditi|raveena|priya|zira|hazel|susan|samantha|victoria|karen|moira|tessa|aria|jenny|ava|emma|sonia|libby|michelle|natasha|clara|google uk english female|google us english|en-in-x-ena|en-in-x-enc|hi-in-x-hia|hi-in-x-hic/i;

if (typeof window !== 'undefined' && window.speechSynthesis) {
  try { window.speechSynthesis.getVoices(); } catch {}
  try { window.speechSynthesis.onvoiceschanged = () => { try { window.speechSynthesis.getVoices(); } catch {} }; } catch {}
}

function getVoiceGender() {
  const pref = state.user?.voiceGender || localStorage.getItem('sm_voice_gender') || 'female';
  return pref === 'male' ? 'male' : 'female';
}

function syncVoiceGenderUI() {
  const vg = getVoiceGender();
  document.querySelectorAll('.voice-seg button[data-vg]').forEach((b) => {
    b.classList.toggle('on', b.getAttribute('data-vg') === vg);
  });
  const sel = $('set-voice-gender');
  if (sel) sel.value = vg;
}

async function setVoiceGender(gender, opts = {}) {
  const next = gender === 'male' ? 'male' : 'female';
  localStorage.setItem('sm_voice_gender', next);
  if (state.user) state.user.voiceGender = next;
  syncVoiceGenderUI();

  try {
    if (state.token) {
      const { user } = await api('/auth/me', { method: 'PATCH', body: { voiceGender: next } });
      state.user = user;
      syncVoiceGenderUI();
    }
  } catch { /* keep local preference even if offline */ }

  const label = next === 'male' ? 'Male voice' : 'Female voice';
  toast(`Switched to ${label}`);

  if (opts.inLiveCall && liveCall.open) {
    stopLiveRecognition();
    stopSpeaking();
    const msg = next === 'male'
      ? "Switched to male voice. I'm right here with you."
      : "Switched to female voice. I'm right here with you.";
    appendLiveCaption('SoulMate', msg);
    setLivePhase('speaking', `${label} active`);
    speakText(msg, state.user?.lang, () => {
      if (liveCall.open && !liveCall.muted) startLiveListening();
    });
  } else if (opts.preview) {
    const first = (state.user?.name || '').split(/\s+/)[0] || 'there';
    const sample = next === 'male'
      ? `Hey ${first}, I'm speaking in the male voice now. Talk whenever you're comfortable.`
      : `Hey ${first}, I'm speaking in the female voice now. Talk whenever you're comfortable.`;
    speakText(sample, state.user?.lang);
  }
}

const NATURAL_VOICE_RE = /natural|neural|online|wavenet|studio|journey/i;
const GOOGLE_VOICE_RE = /google/i;
const LEGACY_ROBOTIC_RE = /\b(david|zira|mark|hazel|susan|heera|ravi|kalpana|george|richard)\b/i;

function pickVoiceForLang(langCode, voiceGender) {
  if (!window.speechSynthesis) return { voice: null, matchedGender: false };
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return { voice: null, matchedGender: false };

  const target = (SPEECH_LOCALES[langCode] || 'en-IN').toLowerCase();
  const prefix = target.split('-')[0];
  const wantMale = voiceGender === 'male';
  const matchGender = (v) => wantMale
    ? (MALE_VOICE_RE.test(v.name) && !/\bfemale\b/i.test(v.name))
    : (FEMALE_VOICE_RE.test(v.name) && !/\bmale\b/i.test(v.name));

  // Score each voice so Natural/Neural/Online voices always beat legacy robotic SAPI voices
  const scoreVoice = (v) => {
    const vl = v.lang.toLowerCase();
    let s = 0;
    if (vl === target) s += 100;
    else if (vl.startsWith(prefix + '-')) s += 70;
    else if (prefix === 'en' && vl.startsWith('en-in')) s += 60;
    else if (prefix === 'en' && vl.startsWith('en')) s += 45;
    else if (vl.startsWith('en-in')) s += 15;
    else if (vl.startsWith('en')) s += 10;
    else return -1;

    if (matchGender(v)) s += 50;
    if (NATURAL_VOICE_RE.test(v.name)) s += 40;
    else if (GOOGLE_VOICE_RE.test(v.name)) s += 25;
    if (LEGACY_ROBOTIC_RE.test(v.name)) s -= 20;
    return s;
  };

  let best = null;
  let bestScore = -1;
  for (const v of voices) {
    const s = scoreVoice(v);
    if (s > bestScore) {
      bestScore = s;
      best = v;
    }
  }
  return { voice: best, matchedGender: best ? matchGender(best) : false };
}

function splitSpeechChunks(clean) {
  return clean
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function speakText(text, langCode, onDone) {
  const clean = cleanSpeechText(text);
  stopSpeaking();
  if (!clean) {
    if (onDone) onDone();
    return;
  }
  const lang = langCode || state.user?.lang || 'en';
  const locale = SPEECH_LOCALES[lang] || 'en-IN';
  const voiceGender = getVoiceGender();
  let finished = false;
  const done = () => {
    if (finished) return;
    finished = true;
    clearTimeout(ttsSafetyTimer);
    nativeTtsCallback = null;
    if (onDone) onDone();
  };

  // Safety timeout so live call never gets stuck if TTS engine drops onDone
  const maxMs = Math.max(4500, Math.min(24000, clean.length * 115));
  ttsSafetyTimer = setTimeout(done, maxMs);

  if (hasNativeVoice()) {
    nativeTtsCallback = done;
    try {
      if (typeof window.SoulMateNative.speakWithGender === 'function') {
        window.SoulMateNative.speakWithGender(clean, locale, voiceGender);
      } else {
        window.SoulMateNative.speak(clean, locale);
      }
      return;
    } catch {
      nativeTtsCallback = null;
    }
  }

  if (!window.speechSynthesis) {
    done();
    return;
  }

  const { voice, matchedGender } = pickVoiceForLang(lang, voiceGender);
  const chunks = splitSpeechChunks(clean);
  if (!chunks.length) { done(); return; }

  let idx = 0;
  const speakNext = () => {
    if (finished) return;
    if (idx >= chunks.length) { done(); return; }
    const utter = new SpeechSynthesisUtterance(chunks[idx++]);
    utter.lang = locale;
    if (voice) utter.voice = voice;
    // Keep pitch & rate close to natural human speech (avoid robotic pitch distortion)
    if (voiceGender === 'male') {
      utter.rate = matchedGender ? 0.98 : 0.96;
      utter.pitch = matchedGender ? 0.97 : 0.88;
    } else {
      utter.rate = 0.99;
      utter.pitch = matchedGender ? 1.01 : 1.08;
    }
    utter.onend = () => {
      if (idx < chunks.length) setTimeout(speakNext, 130);
      else done();
    };
    utter.onerror = done;
    try {
      window.speechSynthesis.speak(utter);
    } catch {
      done();
    }
  };
  speakNext();
}

function speakEncoded(encoded) {
  try {
    speakText(decodeURIComponent(encoded), state.user?.lang);
  } catch { /* ignore */ }
}

const voiceRec = {
  active: false,
  recognition: null,
  mediaRecorder: null,
  chunks: [],
  stream: null,
  startedAt: 0,
  transcript: '',
};

async function finishNativeVoiceNote(shouldSend) {
  if (!voiceRec.active) return;
  voiceRec.active = false;
  const durationSec = Math.max(1, Math.round((Date.now() - voiceRec.startedAt) / 1000));
  const btn = $('btn-mic');
  if (btn) btn.classList.remove('rec');
  const input = $('chat-input');
  const text = (voiceRec.transcript || input?.value || '').trim();
  if (input) input.value = '';
  if (!shouldSend || !text) return;
  await sendVoiceMessage({ text, audioBase64: null, mimeType: null, durationSec });
}

async function toggleVoiceNote() {
  if (voiceRec.active) {
    if (hasNativeVoice()) {
      try { window.SoulMateNative.stopListening(); } catch {}
      setTimeout(() => { if (voiceRec.active) finishNativeVoiceNote(true); }, 650);
    } else {
      stopVoiceNote(true);
    }
    return;
  }

  stopSpeaking();
  const btn = $('btn-mic');
  const input = $('chat-input');
  voiceRec.active = true;
  voiceRec.startedAt = Date.now();
  voiceRec.transcript = '';
  voiceRec.chunks = [];
  if (btn) btn.classList.add('rec');

  // Native Android APK path (Google SpeechRecognizer)
  if (hasNativeVoice()) {
    nativeSpeechMode = 'note';
    const locale = SPEECH_LOCALES[state.user?.lang] || 'en-IN';
    try {
      window.SoulMateNative.startListening(locale);
      toast('Listening… speak now');
      return;
    } catch {
      nativeSpeechMode = null;
      voiceRec.active = false;
      if (btn) btn.classList.remove('rec');
      toast('Could not start microphone');
      return;
    }
  }

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  // Avoid simultaneous getUserMedia + SpeechRecognition mic lock on mobile browsers
  if (!isMobileUA() && navigator.mediaDevices?.getUserMedia && window.MediaRecorder) {
    try {
      voiceRec.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(voiceRec.stream);
      mr.ondataavailable = (e) => { if (e.data.size > 0) voiceRec.chunks.push(e.data); };
      mr.start();
      voiceRec.mediaRecorder = mr;
    } catch {
      voiceRec.stream = null;
    }
  }

  if (SR) {
    const rec = new SR();
    rec.lang = SPEECH_LOCALES[state.user?.lang] || 'en-IN';
    rec.interimResults = true;
    rec.continuous = !isMobileUA();
    rec.onresult = (e) => {
      let full = '';
      for (let i = 0; i < e.results.length; i++) full += e.results[i][0].transcript;
      voiceRec.transcript = full.trim();
      if (input) input.value = voiceRec.transcript;
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed') {
        toast('Microphone permission denied');
        stopVoiceNote(false);
      }
    };
    rec.onend = () => {
      if (voiceRec.active) stopVoiceNote(true);
    };
    voiceRec.recognition = rec;
    try {
      rec.start();
      toast('Listening… tap mic again to send');
    } catch {
      stopVoiceNote(false);
    }
  } else if (voiceRec.mediaRecorder) {
    toast('Recording voice note… tap mic again to send');
  } else {
    voiceRec.active = false;
    if (btn) btn.classList.remove('rec');
    toast('For mobile mic access, use the SoulMate Android app (APK) or Chrome on HTTPS');
  }
}

function blobToBase64(blob) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = String(reader.result || '');
      resolve(res.includes(',') ? res.split(',')[1] : '');
    };
    reader.readAsDataURL(blob);
  });
}

async function stopVoiceNote(shouldSend) {
  if (!voiceRec.active) return;
  voiceRec.active = false;
  const durationSec = Math.max(1, Math.round((Date.now() - voiceRec.startedAt) / 1000));
  const btn = $('btn-mic');
  if (btn) btn.classList.remove('rec');

  if (voiceRec.recognition) {
    try { voiceRec.recognition.onend = null; voiceRec.recognition.stop(); } catch {}
    voiceRec.recognition = null;
  }

  let audioBase64 = null;
  let mimeType = null;
  if (voiceRec.mediaRecorder) {
    const mr = voiceRec.mediaRecorder;
    voiceRec.mediaRecorder = null;
    await new Promise((resolve) => {
      mr.onstop = resolve;
      try { mr.stop(); } catch { resolve(); }
    });
    if (voiceRec.chunks.length) {
      mimeType = mr.mimeType || 'audio/webm';
      const blob = new Blob(voiceRec.chunks, { type: mimeType });
      if (blob.size < 2_500_000) audioBase64 = await blobToBase64(blob);
    }
  }
  if (voiceRec.stream) {
    voiceRec.stream.getTracks().forEach((t) => t.stop());
    voiceRec.stream = null;
  }

  if (!shouldSend) return;
  const input = $('chat-input');
  const text = (voiceRec.transcript || input?.value || '').trim();
  if (input) input.value = '';
  if (!text && !audioBase64) {
    toast('Didn\'t catch anything — try speaking again');
    return;
  }
  await sendVoiceMessage({ text, audioBase64, mimeType, durationSec });
}

async function sendVoiceMessage({ text, audioBase64, mimeType, durationSec }) {
  if (state.chatBusy) return;
  state.chatBusy = true;
  const feed = $('chat-feed');
  const presence = $('chat-presence');
  if (presence) presence.innerHTML = '<i class="dot typing-dot"></i>typing…';

  feed.insertAdjacentHTML('beforeend', renderUserBubble({
    role: 'user', kind: 'voice', content: text || '[Voice note]', durationSec,
  }));
  feed.insertAdjacentHTML('beforeend', `<div class="msg ai typing" id="typing"><span></span><span></span><span></span></div>`);
  feed.scrollTop = feed.scrollHeight;

  try {
    const res = await api('/chat/voice', {
      method: 'POST',
      body: { text, audioBase64, mimeType, durationSec },
    });
    await renderChatResponse(res, feed, true);
  } catch (err) {
    $('typing')?.remove();
    feed.insertAdjacentHTML('beforeend', `<div class="msg sys">${esc(err.message)}</div>`);
  } finally {
    if (presence) presence.innerHTML = '<i class="dot"></i>online';
    state.chatBusy = false;
  }
}

async function renderChatResponse(res, feed, forceSpeak = false) {
  if (res.lang && res.lang !== state.user.lang) {
    state.user.lang = res.lang;
    const sel = $('chat-lang');
    if (sel) sel.value = res.lang;
    const lbl = $('chat-lang-label');
    if (lbl) lbl.textContent = LANGUAGES[res.lang] || res.lang;
    toast(`Language switched to ${LANGUAGES[res.lang] || res.lang}`);
  }
  const bubbles = splitBubbles(res.reply);

  for (let i = 0; i < bubbles.length; i++) {
    $('typing')?.remove();
    feed.insertAdjacentHTML('beforeend', renderAiBubble(bubbles[i]));
    feed.scrollTop = feed.scrollHeight;
    if (i < bubbles.length - 1) {
      feed.insertAdjacentHTML('beforeend', `<div class="msg ai typing" id="typing"><span></span><span></span><span></span></div>`);
      feed.scrollTop = feed.scrollHeight;
      await wait(Math.min(700, 260 + bubbles[i + 1].length * 4));
    }
  }
  $('typing')?.remove();

  if (forceSpeak || state.user?.voice !== false) {
    speakText(res.spokenText || res.reply, res.lang || state.user?.lang);
  }

  if (res.crisis && res.helplines) {
    feed.insertAdjacentHTML('beforeend',
      `<div class="msg sys" style="border-color:rgba(251,113,133,.4);background:rgba(251,113,133,.08)">
        ${res.helplines.map((h) => `<b>${esc(h.name)}</b> ${esc(h.detail)}`).join(' · ')}
      </div>`);
  }
  if (res.suggestChill && !res.crisis) {
    const isHi = (res.lang || state.user?.lang) === 'hi';
    const isTa = (res.lang || state.user?.lang) === 'ta';
    const title = isHi ? 'Thoda mind divert karein saath mein? 💙'
      : isTa ? 'Konjam mind divert pannalama serndhu? 💙'
      : 'Want a quick 2-minute distraction together? 💙';
    const desc = isHi ? 'Jab mood heavy ho, ek chhota game ya funny Reels saath dekhne se thoda light feel hota hai.'
      : isTa ? 'Mood heavy ah irukkumbothu oru chinna game illa funny Shorts serndhu paatha konjam light aagum.'
      : 'When your head feels heavy, playing a quick game or watching funny Shorts together can give you a little breather.';
    feed.insertAdjacentHTML('beforeend', `
      <div class="chill-offer">
        <div class="t">${title}</div>
        <div class="d">${desc}</div>
        <div class="btns">
          <button class="btn sm primary" onclick="openChill('games')">🎮 Play a game together</button>
          <button class="btn sm" onclick="openChill('watch')">🎬 Watch Reels together</button>
        </div>
      </div>`);
  }
  if (res.psychiatrist) {
    feed.insertAdjacentHTML('beforeend', doctorCard(res.psychiatrist));
  }
  feed.scrollTop = feed.scrollHeight;
}

async function sendChat() {
  const input = $('chat-input');
  const text = (input?.value || '').trim();
  if (!text || state.chatBusy) return;
  input.value = '';
  state.chatBusy = true;

  const feed = $('chat-feed');
  const presence = $('chat-presence');
  if (presence) presence.innerHTML = '<i class="dot typing-dot"></i>typing…';

  feed.insertAdjacentHTML('beforeend', `<div class="msg user">${esc(text)}</div>`);
  feed.insertAdjacentHTML('beforeend', `<div class="msg ai typing" id="typing"><span></span><span></span><span></span></div>`);
  feed.scrollTop = feed.scrollHeight;

  try {
    const res = await api('/chat', { method: 'POST', body: { text } });
    await renderChatResponse(res, feed, false);
  } catch (err) {
    $('typing')?.remove();
    feed.insertAdjacentHTML('beforeend', `<div class="msg sys">${esc(err.message)}</div>`);
  } finally {
    if (presence) presence.innerHTML = '<i class="dot"></i>online';
    state.chatBusy = false;
  }
}

/* ---------------- Live Call with Google Gemini ---------------- */

const liveCall = {
  open: false,
  phase: 'idle', // connecting | listening | thinking | speaking | muted
  muted: false,
  showCaptions: true,
  startedAt: 0,
  turns: 0,
  timerId: null,
  recognition: null,
  stream: null,
  audioCtx: null,
  analyser: null,
  rafId: null,
  captions: [],
  busy: false,
  micAvailable: true,
  nativeRms: 0,
};

function setLivePhase(phase, subText) {
  liveCall.phase = phase;
  const orb = $('live-orb-wrap');
  if (orb) orb.className = `live-orb-wrap ${phase}`;
  const statusEl = $('live-status');
  const subEl = $('live-sub');
  const labels = {
    connecting: 'Connecting to SoulMate…',
    listening: 'Listening…',
    thinking: 'SoulMate is thinking…',
    speaking: 'SoulMate is speaking…',
    muted: 'Microphone muted',
  };
  if (statusEl) statusEl.textContent = labels[phase] || 'Live';
  if (subEl && subText !== undefined) subEl.textContent = subText;
}

function appendLiveCaption(who, text) {
  liveCall.captions.push({ who, text });
  if (liveCall.captions.length > 10) liveCall.captions.shift();
  const box = $('live-captions');
  if (!box) return;
  box.style.display = liveCall.showCaptions ? 'block' : 'none';
  box.innerHTML = liveCall.captions.map((c) =>
    `<div class="live-cap-row ${c.who === 'You' ? 'me' : ''}"><b>${esc(c.who)}:</b>${esc(c.text)}</div>`).join('');
  box.scrollTop = box.scrollHeight;
}

function animateLiveBars() {
  if (!liveCall.open) return;
  const bars = document.querySelectorAll('#live-bars span');
  if (bars.length) {
    if (liveCall.phase === 'listening' && !liveCall.muted) {
      if (liveCall.analyser) {
        const data = new Uint8Array(liveCall.analyser.frequencyBinCount);
        liveCall.analyser.getByteFrequencyData(data);
        bars.forEach((b, i) => {
          const val = data[i * 3 + 2] || 0;
          b.style.height = `${Math.max(6, Math.min(34, Math.round((val / 255) * 34)))}px`;
        });
      } else {
        const level = liveCall.nativeRms || 0.12;
        const t = Date.now() / 110;
        bars.forEach((b, i) => {
          const wave = 0.45 + 0.55 * Math.abs(Math.sin(t + i * 0.65));
          const h = 6 + wave * (8 + level * 26);
          b.style.height = `${Math.min(34, Math.round(h))}px`;
        });
      }
    } else if (liveCall.phase === 'speaking') {
      const t = Date.now() / 120;
      bars.forEach((b, i) => {
        const h = 10 + Math.abs(Math.sin(t + i * 0.7)) * 22;
        b.style.height = `${Math.round(h)}px`;
      });
    } else {
      bars.forEach((b) => { b.style.height = '6px'; });
    }
  }
  liveCall.rafId = requestAnimationFrame(animateLiveBars);
}

async function openLiveCall() {
  if (liveCall.open) return;
  stopSpeaking();
  if (voiceRec.active) {
    if (hasNativeVoice()) {
      nativeSpeechMode = null;
      try { window.SoulMateNative.cancelListening(); } catch {}
      voiceRec.active = false;
      $('btn-mic')?.classList.remove('rec');
    } else {
      await stopVoiceNote(false);
    }
  }

  liveCall.open = true;
  liveCall.muted = false;
  liveCall.startedAt = Date.now();
  liveCall.turns = 0;
  liveCall.captions = [];
  liveCall.busy = false;
  liveCall.micAvailable = true;

  const el = document.createElement('div');
  el.id = 'live-call-overlay';
  el.className = 'live-overlay';
  const liveVg = getVoiceGender();
  el.innerHTML = `
    <div class="live-top">
      <div class="live-badge"><span class="g-dot"></span><span>Live Call with SoulMate · Powered by Google</span></div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end">
        <div class="voice-seg sm" role="group" aria-label="Choose Female or Male voice" title="Switch voice comfort">
          <button type="button" data-vg="female" class="${liveVg === 'female' ? 'on' : ''}" onclick="setVoiceGender('female', { inLiveCall: true })">👩 Female</button>
          <button type="button" data-vg="male" class="${liveVg === 'male' ? 'on' : ''}" onclick="setVoiceGender('male', { inLiveCall: true })">👨 Male</button>
        </div>
        <select class="act" id="live-lang" onchange="switchLiveLang(this.value)" style="padding:7px 12px;font-size:12px;background:rgba(12,24,26,.9);color:var(--ink)">
          ${Object.entries(LANGUAGES).map(([k, v]) => `<option value="${k}" ${state.user.lang === k ? 'selected' : ''}>${v}</option>`).join('')}
        </select>
        <span class="live-timer" id="live-timer">00:00</span>
      </div>
    </div>

    <div class="live-stage">
      <div class="live-cam-pip" id="live-cam-pip" style="display:none" onclick="scanCameraEmotionNow()" title="Tap to re-scan your live emotion">
        <video id="live-cam-video" autoplay muted playsinline></video>
        <span class="cam-pill" id="live-cam-pill">Scanning emotion…</span>
      </div>
      <div class="live-screen-pip" id="live-screen-pip" style="display:none">
        <span class="pip-tag" id="live-pip-tag">● SoulMate sees your screen</span>
        <video id="live-screen-video" autoplay muted playsinline></video>
        <img id="live-screen-img" alt="Shared snapshot" style="display:none">
        <div class="live-screen-actions">
          <button class="btn sm primary" onclick="reactToLiveScreenNow()">👀 React to this!</button>
          <button class="btn sm danger" onclick="stopScreenShare(false)">Stop Share</button>
        </div>
      </div>
      <div class="live-orb-wrap connecting" id="live-orb-wrap" onclick="tapLiveOrb()" title="Tap to interrupt and speak">
        <div class="live-ring"></div>
        <div class="live-ring r2"></div>
        <div class="live-orb"></div>
      </div>

      <div class="live-bars" id="live-bars">${'<span></span>'.repeat(11)}</div>
      <div class="live-status" id="live-status">Connecting to SoulMate…</div>
      <div class="live-sub" id="live-sub">Powered by Google · Speak naturally, tap the orb to interrupt</div>
      <div id="live-crisis" style="width:100%;margin-top:10px"></div>
      <div class="live-captions" id="live-captions"></div>

      <div class="live-fallback">
        <input id="live-text-input" placeholder="Or type a message during the call…" onkeydown="if(event.key==='Enter')sendLiveTyped()">
        <button class="btn sm primary" onclick="sendLiveTyped()">Send</button>
      </div>
      <input type="file" id="live-snap-input" accept="image/*" style="display:none" onchange="onLiveSnapshotSelected(this)">
    </div>

    <div class="live-controls">
      <button class="call-btn" id="live-btn-mute" onclick="toggleLiveMute()" title="Mute / Unmute">${icon('mic', 22)}</button>
      <button class="call-btn" id="live-btn-cam" onclick="toggleLiveCameraEmotion()" title="Live Camera Emotion Detection">${icon('camera', 22)}</button>
      <button class="call-btn" id="live-btn-screen" onclick="toggleLiveScreenShare()" title="Share screen / Reel with SoulMate">${icon('screen', 22)}</button>
      <button class="call-btn end" onclick="endLiveCall()" title="End call">${icon('phoneOff', 24)}</button>
      <button class="call-btn active" id="live-btn-cap" onclick="toggleLiveCaptions()" title="Toggle live captions">${icon('captions', 22)}</button>
    </div>
  `;
  document.body.appendChild(el);

  // Start ticking timer
  liveCall.timerId = setInterval(() => {
    const sec = Math.floor((Date.now() - liveCall.startedAt) / 1000);
    const tEl = $('live-timer');
    if (tEl) tEl.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  }, 500);

  // Initialize Web Audio analyser on desktop browsers only (on mobile/Android, holding getUserMedia locks mic from SpeechRecognizer)
  if (!hasNativeVoice() && !isMobileUA() && navigator.mediaDevices?.getUserMedia) {
    try {
      liveCall.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        liveCall.audioCtx = new AC();
        const src = liveCall.audioCtx.createMediaStreamSource(liveCall.stream);
        liveCall.analyser = liveCall.audioCtx.createAnalyser();
        liveCall.analyser.fftSize = 64;
        src.connect(liveCall.analyser);
      }
    } catch {
      liveCall.micAvailable = false;
      toast('Mic unavailable — you can still chat in the box below');
    }
  } else if (!hasNativeVoice() && !(window.SpeechRecognition || window.webkitSpeechRecognition)) {
    liveCall.micAvailable = false;
  }

  animateLiveBars();

  // Warm spoken greeting when the call connects
  const firstName = (state.user?.name || '').split(/\s+/)[0] || '';
  const greetFn = CHAT_GREETINGS[state.user?.lang] || CHAT_GREETINGS.en;
  const greet = greetFn(firstName || 'there');
  appendLiveCaption('SoulMate', greet);
  setLivePhase('speaking', 'Tap the orb anytime to interrupt');
  speakText(greet, state.user?.lang, () => {
    if (liveCall.open && !liveCall.muted) startLiveListening();
  });
}

function startLiveListening() {
  if (!liveCall.open || liveCall.muted || liveCall.busy) return;
  stopLiveRecognition();

  // Native Android APK path — uses Google SpeechRecognizer directly
  if (hasNativeVoice()) {
    nativeSpeechMode = 'live';
    setLivePhase('listening', 'Listening — go ahead, I am here');
    const locale = SPEECH_LOCALES[state.user?.lang] || 'en-IN';
    try {
      window.SoulMateNative.startListening(locale);
    } catch {
      nativeSpeechMode = null;
      setLivePhase('listening', 'Tap the orb to start speaking');
    }
    return;
  }

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR || !liveCall.micAvailable) {
    const hint = isMobileUA() && location.protocol === 'http:' && location.hostname !== 'localhost'
      ? 'For live mic on phone, use the SoulMate Android app (APK) or type below'
      : 'Type below to talk live with SoulMate (mic requires Chrome/Edge or Android APK)';
    setLivePhase('listening', hint);
    return;
  }
  setLivePhase('listening', 'Listening — go ahead, I am here');
  const rec = new SR();
  rec.lang = SPEECH_LOCALES[state.user?.lang] || 'en-IN';
  rec.interimResults = true;
  rec.continuous = false;
  let finalText = '';

  rec.onresult = (e) => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const piece = e.results[i][0].transcript;
      if (e.results[i].isFinal) finalText += piece + ' ';
      else interim += piece;
    }
    const subEl = $('live-sub');
    const preview = (finalText + interim).trim();
    if (subEl && preview) subEl.textContent = `“${preview}”`;
  };

  rec.onerror = (e) => {
    if (e.error === 'not-allowed') {
      liveCall.micAvailable = false;
      setLivePhase('muted', 'Mic permission denied — use the text box below');
    }
  };

  rec.onend = () => {
    liveCall.recognition = null;
    if (!liveCall.open || liveCall.muted) return;
    const spoken = finalText.trim();
    if (spoken) {
      handleLiveUserTurn(spoken);
    } else if (!liveCall.busy && liveCall.phase === 'listening') {
      setTimeout(() => { if (liveCall.open && !liveCall.muted && !liveCall.busy) startLiveListening(); }, 250);
    }
  };

  liveCall.recognition = rec;
  try {
    rec.start();
  } catch {
    setTimeout(() => { if (liveCall.open && !liveCall.muted && !liveCall.busy) startLiveListening(); }, 500);
  }
}

function stopLiveRecognition() {
  if (nativeSpeechMode === 'live') {
    nativeSpeechMode = null;
    liveCall.nativeRms = 0;
    if (hasNativeVoice()) {
      try { window.SoulMateNative.cancelListening(); } catch {}
    }
  }
  if (liveCall.recognition) {
    try { liveCall.recognition.onend = null; liveCall.recognition.stop(); } catch {}
    liveCall.recognition = null;
  }
}

async function handleLiveUserTurn(text) {
  if (!liveCall.open || liveCall.busy) return;
  liveCall.busy = true;
  stopLiveRecognition();
  stopSpeaking();
  liveCall.turns += 1;
  appendLiveCaption('You', text);
  setLivePhase('thinking', 'SoulMate is replying · Powered by Google');

  try {
    const body = { text };
    if (screenShare.active && screenShare.mode === 'live') {
      const frame = screenShare.snapshotBase64 || captureScreenFrame($('live-screen-video'));
      if (frame) {
        body.imageBase64 = frame;
        body.imageMimeType = 'image/jpeg';
      }
    }
    const res = await api('/chat/live-turn', { method: 'POST', body });
    if (!liveCall.open) return;
    if (res.lang && res.lang !== state.user.lang) {
      state.user.lang = res.lang;
      const sel = $('live-lang');
      if (sel) sel.value = res.lang;
    }
    appendLiveCaption('SoulMate', res.reply.replace(/\n+/g, ' '));
    if (res.crisis && res.helplines) {
      const box = $('live-crisis');
      if (box) {
        box.innerHTML = `<div class="note danger" style="text-align:center">${res.helplines.map((h) => `<b>${esc(h.name)}</b> ${esc(h.detail)}`).join(' · ')}</div>`;
      }
    }
    setLivePhase('speaking', 'Tap the orb to interrupt and speak');
    liveCall.busy = false;
    speakText(res.spokenText || res.reply, res.lang || state.user?.lang, () => {
      if (liveCall.open && !liveCall.muted && !liveCall.busy) startLiveListening();
    });
  } catch (err) {
    liveCall.busy = false;
    appendLiveCaption('System', err.message);
    if (liveCall.open && !liveCall.muted) startLiveListening();
  }
}

function sendLiveTyped() {
  const inp = $('live-text-input');
  const text = (inp?.value || '').trim();
  if (!text) return;
  inp.value = '';
  handleLiveUserTurn(text);
}

function tapLiveOrb() {
  if (!liveCall.open) return;
  if (liveCall.muted) {
    toggleLiveMute();
    return;
  }
  stopSpeaking();
  if (!liveCall.busy) startLiveListening();
}

function toggleLiveMute() {
  liveCall.muted = !liveCall.muted;
  const btn = $('live-btn-mute');
  if (btn) {
    btn.innerHTML = icon(liveCall.muted ? 'micOff' : 'mic', 22);
    btn.classList.toggle('active', liveCall.muted);
  }
  if (liveCall.muted) {
    stopLiveRecognition();
    setLivePhase('muted', 'Tap mic to resume speaking');
  } else {
    startLiveListening();
  }
}

function toggleLiveCaptions() {
  liveCall.showCaptions = !liveCall.showCaptions;
  const box = $('live-captions');
  if (box) box.style.display = liveCall.showCaptions ? 'block' : 'none';
  $('live-btn-cap')?.classList.toggle('active', liveCall.showCaptions);
}

async function switchLiveLang(lang) {
  await switchChatLang(lang);
  if (liveCall.open && liveCall.phase === 'listening' && !liveCall.muted) {
    startLiveListening();
  }
}

async function endLiveCall() {
  if (!liveCall.open) return;
  liveCall.open = false;
  const durationSec = Math.max(1, Math.round((Date.now() - liveCall.startedAt) / 1000));
  const turns = liveCall.turns;

  clearInterval(liveCall.timerId);
  cancelAnimationFrame(liveCall.rafId);
  stopLiveRecognition();
  stopSpeaking();
  if (screenShare.active && screenShare.mode === 'live') stopScreenShare(false);
  if (camEmo.active && camEmo.mode === 'live') stopCameraEmotion(false);

  if (liveCall.stream) {
    liveCall.stream.getTracks().forEach((t) => t.stop());
    liveCall.stream = null;
  }
  if (liveCall.audioCtx) {
    try { await liveCall.audioCtx.close(); } catch {}
    liveCall.audioCtx = null;
    liveCall.analyser = null;
  }
  $('live-call-overlay')?.remove();

  try {
    await api('/chat/call-log', { method: 'POST', body: { durationSec, turns } });
    toast(`Live call ended (${fmtDur(durationSec)})`);
  } catch { /* ignore */ }

  if (state.view === 'chat' || state.view === 'home') render();
}

/* ---------------- chill: play games & watch reels together ---------------- */

const CURATED_REELS = [
  { id: 'funny-1', platform: 'YouTube Shorts', category: 'funny', title: 'Try Not To Laugh — Instant Mood Boost 😂', embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0&playsinline=1', openUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
  { id: 'cute-1', platform: 'YouTube Shorts', category: 'cute', title: 'Cute Golden Retriever Puppies Being Silly 🐶', embedUrl: 'https://www.youtube.com/embed/3dcli9i_pvA?rel=0&playsinline=1', openUrl: 'https://www.youtube.com/watch?v=3dcli9i_pvA' },
  { id: 'calm-1', platform: 'YouTube Shorts', category: 'calm', title: 'Peaceful Rain & Cozy Lofi Breather 🌿', embedUrl: 'https://www.youtube.com/embed/jfKfPfyJRdk?rel=0&playsinline=1', openUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk' },
  { id: 'cute-2', platform: 'YouTube Shorts', category: 'cute', title: 'Baby Kittens Learning to Jump 🐱', embedUrl: 'https://www.youtube.com/embed/y0sF5xhGreA?rel=0&playsinline=1', openUrl: 'https://www.youtube.com/watch?v=y0sF5xhGreA' },
  { id: 'calm-2', platform: 'YouTube Shorts', category: 'calm', title: 'Ocean Waves & Sunset Calm 🌊', embedUrl: 'https://www.youtube.com/embed/WHPEKLQID4U?rel=0&playsinline=1', openUrl: 'https://www.youtube.com/watch?v=WHPEKLQID4U' },
];

const WYR_QUESTIONS = [
  ['Unlimited free biryani & pizza for life 🍕', 'Never feel sleepy during boring lectures or meetings ⚡'],
  ['Be able to speak every language fluently 🌍', 'Be able to talk to dogs and cats 🐶🐱'],
  ['Teleport anywhere in the world instantly ✈️', 'Pause time for 1 hour every day for naps ⏸️'],
  ['Always have 100% phone battery & fast Wi-Fi 📶', 'Always find the best parking & window seat 🪟'],
  ['Go back 5 years with what you know now ⏪', 'See one happy day from 5 years in the future ⏩'],
  ['Have a personal chef who makes chai & snacks ☕', 'Never have to do laundry or dishes again ✨'],
  ['Live in a cozy mountain cabin with snow 🏔️', 'Live in a chill beach house by the waves 🏖️'],
  ['Read minds for 10 minutes a day 🧠', 'Become invisible for 10 minutes a day 👻'],
];

const STRESS_BUBBLE_WORDS = ['Overthinking', 'Stress', 'Tension', 'Doubt', 'Pressure', 'Worry', 'Tired', 'Noise', 'Heavy', 'Panic'];
const BUBBLE_GRADS = [
  'linear-gradient(135deg,#22D3EE,#4ADE80)',
  'linear-gradient(135deg,#60A5FA,#22D3EE)',
  'linear-gradient(135deg,#4ADE80,#A3E635)',
  'linear-gradient(135deg,#FCD34D,#FB923C)',
  'linear-gradient(135deg,#C084FC,#60A5FA)',
];

const chill = {
  tab: 'games', // 'games' | 'watch'
  game: 'ttt',  // 'ttt' | 'chess' | 'carrom' | 'pop' | 'wyr'
  gameMsg: 'Hey! Pick a quick game — let us take your mind off things for a couple of minutes 😊',
  ttt: { board: Array(9).fill(''), over: false, winLine: [], busy: false, scores: { you: 0, sm: 0, tie: 0 } },
  chess: null,
  carrom: null,
  pop: { active: false, score: 0, best: 0, left: 20, tickId: null, spawnId: null },
  wyr: { idx: 0, picked: null },
  watch: {
    idx: 0,
    customReel: null,
    speakReactions: false,
    feed: [{ who: 'SoulMate', text: 'Let\'s watch some Reels & Shorts together! Hit a reaction button or paste any Instagram Reel / YouTube Short link and I\'ll react with you 🎬' }],
  },
};

function openChill(tab = 'games', game = null) {
  chill.tab = tab;
  if (game) chill.game = game;
  go('chill');
}

function setChillTab(tab) {
  stopPopGame();
  chill.tab = tab;
  render();
}

function setChillGame(game) {
  stopPopGame();
  const firstChess = game === 'chess' && !chill.chess;
  const firstCarrom = game === 'carrom' && !chill.carrom;
  chill.game = game;
  render();
  if (firstChess) fetchGameReaction('Chess', 'chess_start');
  if (firstCarrom) fetchGameReaction('Carrom', 'carrom_start');
}

async function fetchGameReaction(game, event, detail = '') {
  try {
    const res = await api('/chat/game-react', { method: 'POST', body: { game, event, detail } });
    chill.gameMsg = res.reply;
    const box = $('chill-game-msg');
    if (box) box.textContent = res.reply;
    if (state.user?.voice !== false && chill.tab === 'games') {
      speakText(res.spokenText || res.reply, res.lang || state.user?.lang);
    }
  } catch { /* keep current */ }
}

async function viewChill() {
  return `
    <div class="pagehead">
      <div>
        <h1>Chill with SoulMate</h1>
        <div class="sub">Play a quick game or watch Reels & Shorts together whenever your mind feels heavy</div>
      </div>
      <div class="actions">
        <button class="act${chill.tab === 'games' ? ' primary' : ''}" onclick="setChillTab('games')">${icon('game', 14)} Play Games</button>
        <button class="act${chill.tab === 'watch' ? ' primary' : ''}" onclick="setChillTab('watch')">${icon('reel', 14)} Watch Reels Together</button>
      </div>
    </div>

    ${chill.tab === 'games' ? renderGamesSection() : renderWatchSection()}

    ${state.user?.role === 'psychiatrist' ? '' : `
    <section class="card" style="margin-top:14px">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
        <div>
          <div style="font-size:13.5px;font-weight:600">Feeling even a little lighter?</div>
          <div class="muted">Tap to update your mood tracker right away</div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          <button class="btn sm primary" onclick="chillMoodCheck(4, 'Felt better after chilling with SoulMate')">😊 Better</button>
          <button class="btn sm" onclick="chillMoodCheck(3, 'A bit lighter after a quick break')">🙂 A bit lighter</button>
          <button class="btn sm" onclick="go('chat')">💙 Back to Talk</button>
        </div>
      </div>
    </section>`}
  `;
}

async function chillMoodCheck(score, note) {
  try {
    await api('/mood', { method: 'POST', body: { score, note } });
    toast('Mood updated — glad you took a breather 💙');
  } catch (err) { toast(err.message); }
}

function renderGamesSection() {
  return `
    <div class="chill-subtabs">
      <button class="slot${chill.game === 'ttt' ? ' on' : ''}" onclick="setChillGame('ttt')">❌⭕ Tic-Tac-Toe</button>
      <button class="slot${chill.game === 'chess' ? ' on' : ''}" onclick="setChillGame('chess')">♟️ Chess</button>
      <button class="slot${chill.game === 'carrom' ? ' on' : ''}" onclick="setChillGame('carrom')">🎯 Carrom</button>
      <button class="slot${chill.game === 'pop' ? ' on' : ''}" onclick="setChillGame('pop')">🫧 Stress Bubble Pop</button>
      <button class="slot${chill.game === 'wyr' ? ' on' : ''}" onclick="setChillGame('wyr')">🤔 Would You Rather</button>
    </div>

    <div class="sm-react-box">
      <div class="sm-av"></div>
      <div class="sm-txt" id="chill-game-msg">${esc(chill.gameMsg)}</div>
    </div>

    ${chill.game === 'ttt' ? renderTicTacToe()
      : chill.game === 'chess' ? renderChess()
      : chill.game === 'carrom' ? renderCarrom()
      : chill.game === 'pop' ? renderBubblePop()
      : renderWyr()}
  `;
}

/* ---- Game 1: Tic-Tac-Toe with SoulMate ---- */

const TTT_LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

function tttWinner(b) {
  for (const line of TTT_LINES) {
    const [a, c, d] = line;
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return { winner: b[a], line };
  }
  if (b.every(Boolean)) return { winner: 'draw', line: [] };
  return null;
}

function renderTicTacToe() {
  const { board, winLine, scores } = chill.ttt;
  return `
    <section class="card">
      <div class="ch"><span class="ico">${icon('game', 14)}</span><span>Tic-Tac-Toe vs SoulMate</span>
        <span class="spacer"></span><button class="btn sm" onclick="resetTtt()">New round</button></div>
      <div class="ttt-board">
        ${board.map((cell, i) => `
          <button class="ttt-cell ${cell === 'X' ? 'x' : cell === 'O' ? 'o' : ''}${winLine.includes(i) ? ' win' : ''}"
                  onclick="playTtt(${i})" ${cell || chill.ttt.over || chill.ttt.busy ? 'disabled' : ''}>${cell}</button>`).join('')}
      </div>
      <div class="ttt-scores">
        <span>You (X): <b>${scores.you}</b></span>
        <span>SoulMate (O): <b>${scores.sm}</b></span>
        <span>Ties: <b>${scores.tie}</b></span>
      </div>
    </section>
  `;
}

function resetTtt() {
  chill.ttt.board = Array(9).fill('');
  chill.ttt.over = false;
  chill.ttt.winLine = [];
  chill.ttt.busy = false;
  render();
  fetchGameReaction('Tic-Tac-Toe', 'ttt_start');
}

function chooseSoulMateTttMove(b) {
  const empty = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  if (!empty.length) return -1;
  // Win if possible
  for (const i of empty) {
    const copy = [...b]; copy[i] = 'O';
    if (tttWinner(copy)?.winner === 'O') return i;
  }
  // Block player ~75% of the time so the user can genuinely win and have fun!
  if (Math.random() < 0.75) {
    for (const i of empty) {
      const copy = [...b]; copy[i] = 'X';
      if (tttWinner(copy)?.winner === 'X') return i;
    }
  }
  if (!b[4] && Math.random() < 0.65) return 4;
  return empty[Math.floor(Math.random() * empty.length)];
}

async function playTtt(idx) {
  const t = chill.ttt;
  if (t.over || t.busy || t.board[idx]) return;
  t.board[idx] = 'X';
  const check1 = tttWinner(t.board);
  if (check1) {
    t.over = true;
    t.winLine = check1.line;
    if (check1.winner === 'X') t.scores.you += 1;
    else t.scores.tie += 1;
    render();
    fetchGameReaction('Tic-Tac-Toe', check1.winner === 'X' ? 'ttt_user_win' : 'ttt_draw');
    return;
  }

  t.busy = true;
  render();
  await wait(420);
  if (state.view !== 'chill' || chill.game !== 'ttt') { t.busy = false; return; }

  const aiIdx = chooseSoulMateTttMove(t.board);
  if (aiIdx >= 0) t.board[aiIdx] = 'O';
  t.busy = false;

  const check2 = tttWinner(t.board);
  if (check2) {
    t.over = true;
    t.winLine = check2.line;
    if (check2.winner === 'O') t.scores.sm += 1;
    else t.scores.tie += 1;
    render();
    fetchGameReaction('Tic-Tac-Toe', check2.winner === 'O' ? 'ttt_ai_win' : 'ttt_draw');
  } else {
    render();
    fetchGameReaction('Tic-Tac-Toe', 'ttt_move');
  }
}

/* ---- Game 2: 20-Second Calm Stress Bubble Pop ---- */

function renderBubblePop() {
  const p = chill.pop;
  return `
    <section class="card">
      <div class="ch">
        <span class="ico">${icon('game', 14)}</span>
        <span>Pop the Stress Bubbles · Score: <b id="pop-score">${p.score}</b> · Time: <b id="pop-time">${p.left}s</b></span>
        <span class="spacer"></span>
        <span class="mini">Best: ${p.best}</span>
      </div>
      <div class="pop-arena" id="pop-arena">
        ${!p.active ? `<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:18px;text-align:center">
          <div style="font-size:15px;font-weight:600">${p.score ? `You popped ${p.score} stress bubbles! 🫧` : 'Tap the floating bubbles to pop your stress away'}</div>
          <button class="btn primary" onclick="startPopGame()">${p.score ? 'Play again' : 'Start 20s Pop Game'}</button>
        </div>` : ''}
      </div>
    </section>
  `;
}

function stopPopGame() {
  clearInterval(chill.pop.tickId);
  clearInterval(chill.pop.spawnId);
  chill.pop.tickId = null;
  chill.pop.spawnId = null;
  chill.pop.active = false;
  stopCarromLoop();
}

function spawnStressBubble() {
  const arena = $('pop-arena');
  if (!arena || !chill.pop.active) return;
  if (arena.children.length > 10) return;
  const size = 62 + Math.floor(Math.random() * 26);
  const b = document.createElement('button');
  b.className = 'pop-bubble';
  b.style.width = `${size}px`;
  b.style.height = `${size}px`;
  b.style.left = `${6 + Math.random() * 72}%`;
  b.style.top = `${10 + Math.random() * 64}%`;
  b.style.background = BUBBLE_GRADS[Math.floor(Math.random() * BUBBLE_GRADS.length)];
  b.textContent = STRESS_BUBBLE_WORDS[Math.floor(Math.random() * STRESS_BUBBLE_WORDS.length)];
  b.onclick = () => {
    if (!chill.pop.active || b.classList.contains('popped')) return;
    b.classList.add('popped');
    chill.pop.score += 1;
    const sc = $('pop-score');
    if (sc) sc.textContent = chill.pop.score;
    setTimeout(() => b.remove(), 160);
    spawnStressBubble();
  };
  arena.appendChild(b);
  setTimeout(() => { if (b.parentNode) b.remove(); }, 3400);
}

function startPopGame() {
  stopPopGame();
  chill.pop.active = true;
  chill.pop.score = 0;
  chill.pop.left = 20;
  render();
  fetchGameReaction('Stress Bubble Pop', 'pop_start');
  setTimeout(() => {
    for (let i = 0; i < 4; i++) spawnStressBubble();
    chill.pop.spawnId = setInterval(spawnStressBubble, 650);
    chill.pop.tickId = setInterval(() => {
      chill.pop.left -= 1;
      const tEl = $('pop-time');
      if (tEl) tEl.textContent = `${chill.pop.left}s`;
      if (chill.pop.left <= 0) {
        const finalScore = chill.pop.score;
        if (finalScore > chill.pop.best) chill.pop.best = finalScore;
        stopPopGame();
        render();
        fetchGameReaction('Stress Bubble Pop', 'pop_finish', String(finalScore));
      }
    }, 1000);
  }, 50);
}

/* ---- Game 3: Would You Rather with SoulMate ---- */

function renderWyr() {
  const [optA, optB] = WYR_QUESTIONS[chill.wyr.idx % WYR_QUESTIONS.length];
  return `
    <section class="card">
      <div class="ch"><span class="ico">${icon('game', 14)}</span><span>Would You Rather (${(chill.wyr.idx % WYR_QUESTIONS.length) + 1}/${WYR_QUESTIONS.length})</span>
        <span class="spacer"></span><button class="btn sm" onclick="nextWyr()">Next →</button></div>
      <div class="wyr-grid">
        <button class="wyr-card${chill.wyr.picked === 0 ? ' picked' : ''}" onclick="pickWyr(0)">${esc(optA)}</button>
        <button class="wyr-card${chill.wyr.picked === 1 ? ' picked' : ''}" onclick="pickWyr(1)">${esc(optB)}</button>
      </div>
    </section>
  `;
}

function pickWyr(choiceIdx) {
  const pair = WYR_QUESTIONS[chill.wyr.idx % WYR_QUESTIONS.length];
  chill.wyr.picked = choiceIdx;
  render();
  fetchGameReaction('Would You Rather', 'wyr_react', pair[choiceIdx]);
}

function nextWyr() {
  chill.wyr.idx = (chill.wyr.idx + 1) % WYR_QUESTIONS.length;
  chill.wyr.picked = null;
  render();
}

/* ---- Game 4: Chess vs SoulMate ---- */

const CHESS_GLYPHS = {
  K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙',
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟',
};
const CHESS_VALS = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

function freshChessBoard() {
  return [
    ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
    ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
    ['', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
    ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'],
  ];
}

function ensureChess() {
  if (!chill.chess) {
    chill.chess = {
      board: freshChessBoard(),
      castle: { wK: true, wQ: true, bK: true, bQ: true },
      turn: 'w',
      sel: null,
      legalForSel: [],
      lastMove: null,
      capturedByYou: [],
      capturedBySm: [],
      history: [],
      status: 'Your turn (White)',
      over: false,
      busy: false,
      inCheckSide: null,
    };
  }
  return chill.chess;
}

function chessSide(p) {
  if (!p) return null;
  return p === p.toUpperCase() ? 'w' : 'b';
}

function cloneChessBoard(b) {
  return b.map((row) => [...row]);
}

function chessAttacked(b, tr, tc, bySide) {
  const pawnDir = bySide === 'w' ? 1 : -1;
  const pawnChar = bySide === 'w' ? 'P' : 'p';
  for (const dc of [-1, 1]) {
    const pr = tr + pawnDir;
    const pc = tc + dc;
    if (pr >= 0 && pr < 8 && pc >= 0 && pc < 8 && b[pr][pc] === pawnChar) return true;
  }
  const knightChar = bySide === 'w' ? 'N' : 'n';
  for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
    const nr = tr + dr, nc = tc + dc;
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[nr][nc] === knightChar) return true;
  }
  const kingChar = bySide === 'w' ? 'K' : 'k';
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const kr = tr + dr, kc = tc + dc;
      if (kr >= 0 && kr < 8 && kc >= 0 && kc < 8 && b[kr][kc] === kingChar) return true;
    }
  }
  const rookChar = bySide === 'w' ? 'R' : 'r';
  const queenChar = bySide === 'w' ? 'Q' : 'q';
  for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
    let r = tr + dr, c = tc + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8) {
      const p = b[r][c];
      if (p) { if (p === rookChar || p === queenChar) return true; break; }
      r += dr; c += dc;
    }
  }
  const bishopChar = bySide === 'w' ? 'B' : 'b';
  for (const [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]) {
    let r = tr + dr, c = tc + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8) {
      const p = b[r][c];
      if (p) { if (p === bishopChar || p === queenChar) return true; break; }
      r += dr; c += dc;
    }
  }
  return false;
}

function findChessKing(b, side) {
  const k = side === 'w' ? 'K' : 'k';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (b[r][c] === k) return [r, c];
    }
  }
  return null;
}

function isKingInCheck(b, side) {
  const pos = findChessKing(b, side);
  if (!pos) return false;
  return chessAttacked(b, pos[0], pos[1], side === 'w' ? 'b' : 'w');
}

function applyChessMove(b, move, castle) {
  const nb = cloneChessBoard(b);
  const nc = { ...castle };
  const piece = nb[move.fr][move.fc];
  const captured = nb[move.tr][move.tc] || '';
  nb[move.tr][move.tc] = piece;
  nb[move.fr][move.fc] = '';

  // Auto-promote pawns to Queen
  if (piece === 'P' && move.tr === 0) nb[move.tr][move.tc] = 'Q';
  if (piece === 'p' && move.tr === 7) nb[move.tr][move.tc] = 'q';

  // Handle castling rook movement
  if (move.castle === 'wK') { nb[7][5] = nb[7][7]; nb[7][7] = ''; }
  if (move.castle === 'wQ') { nb[7][3] = nb[7][0]; nb[7][0] = ''; }
  if (move.castle === 'bK') { nb[0][5] = nb[0][7]; nb[0][7] = ''; }
  if (move.castle === 'bQ') { nb[0][3] = nb[0][0]; nb[0][0] = ''; }

  if (piece === 'K') { nc.wK = false; nc.wQ = false; }
  if (piece === 'k') { nc.bK = false; nc.bQ = false; }
  if ((move.fr === 7 && move.fc === 7) || (move.tr === 7 && move.tc === 7)) nc.wK = false;
  if ((move.fr === 7 && move.fc === 0) || (move.tr === 7 && move.tc === 0)) nc.wQ = false;
  if ((move.fr === 0 && move.fc === 7) || (move.tr === 0 && move.tc === 7)) nc.bK = false;
  if ((move.fr === 0 && move.fc === 0) || (move.tr === 0 && move.tc === 0)) nc.bQ = false;

  return { board: nb, castle: nc, captured };
}

function chessLegalMoves(b, side, castle) {
  const opp = side === 'w' ? 'b' : 'w';
  const raw = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = b[r][c];
      if (chessSide(p) !== side) continue;
      const type = p.toLowerCase();

      if (type === 'p') {
        const dir = side === 'w' ? -1 : 1;
        const startRow = side === 'w' ? 6 : 1;
        const r1 = r + dir;
        if (r1 >= 0 && r1 < 8 && !b[r1][c]) {
          raw.push({ fr: r, fc: c, tr: r1, tc: c });
          const r2 = r + dir * 2;
          if (r === startRow && !b[r2][c]) raw.push({ fr: r, fc: c, tr: r2, tc: c });
        }
        for (const dc of [-1, 1]) {
          const nc = c + dc;
          if (r1 >= 0 && r1 < 8 && nc >= 0 && nc < 8 && chessSide(b[r1][nc]) === opp) {
            raw.push({ fr: r, fc: c, tr: r1, tc: nc });
          }
        }
      } else if (type === 'n') {
        for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && chessSide(b[nr][nc]) !== side) {
            raw.push({ fr: r, fc: c, tr: nr, tc: nc });
          }
        }
      } else if (type === 'k') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (!dr && !dc) continue;
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && chessSide(b[nr][nc]) !== side) {
              raw.push({ fr: r, fc: c, tr: nr, tc: nc });
            }
          }
        }
        // Castling
        if (side === 'w' && r === 7 && c === 4 && !isKingInCheck(b, 'w')) {
          if (castle.wK && !b[7][5] && !b[7][6] && b[7][7] === 'R'
            && !chessAttacked(b, 7, 5, 'b') && !chessAttacked(b, 7, 6, 'b')) {
            raw.push({ fr: 7, fc: 4, tr: 7, tc: 6, castle: 'wK' });
          }
          if (castle.wQ && !b[7][3] && !b[7][2] && !b[7][1] && b[7][0] === 'R'
            && !chessAttacked(b, 7, 3, 'b') && !chessAttacked(b, 7, 2, 'b')) {
            raw.push({ fr: 7, fc: 4, tr: 7, tc: 2, castle: 'wQ' });
          }
        }
        if (side === 'b' && r === 0 && c === 4 && !isKingInCheck(b, 'b')) {
          if (castle.bK && !b[0][5] && !b[0][6] && b[0][7] === 'r'
            && !chessAttacked(b, 0, 5, 'w') && !chessAttacked(b, 0, 6, 'w')) {
            raw.push({ fr: 0, fc: 4, tr: 0, tc: 6, castle: 'bK' });
          }
          if (castle.bQ && !b[0][3] && !b[0][2] && !b[0][1] && b[0][0] === 'r'
            && !chessAttacked(b, 0, 3, 'w') && !chessAttacked(b, 0, 2, 'w')) {
            raw.push({ fr: 0, fc: 4, tr: 0, tc: 2, castle: 'bQ' });
          }
        }
      } else {
        const dirs = [];
        if (type === 'r' || type === 'q') dirs.push([-1,0],[1,0],[0,-1],[0,1]);
        if (type === 'b' || type === 'q') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
        for (const [dr, dc] of dirs) {
          let nr = r + dr, nc = c + dc;
          while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const target = b[nr][nc];
            if (!target) {
              raw.push({ fr: r, fc: c, tr: nr, tc: nc });
            } else {
              if (chessSide(target) === opp) raw.push({ fr: r, fc: c, tr: nr, tc: nc });
              break;
            }
            nr += dr; nc += dc;
          }
        }
      }
    }
  }

  return raw.filter((m) => !isKingInCheck(applyChessMove(b, m, castle).board, side));
}

function evalChessForBlack(b) {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = b[r][c];
      if (!p) continue;
      const base = CHESS_VALS[p.toLowerCase()] || 0;
      const centerBonus = (r >= 2 && r <= 5 && c >= 2 && c <= 5) ? 14 : 0;
      const advance = p === 'p' ? r * 8 : p === 'P' ? (7 - r) * 8 : 0;
      const val = base + centerBonus + advance;
      score += chessSide(p) === 'b' ? val : -val;
    }
  }
  return score;
}

function chooseChessAiMove(b, castle) {
  const moves = chessLegalMoves(b, 'b', castle);
  if (!moves.length) return null;
  let bestMove = moves[0];
  let bestScore = -Infinity;

  for (const m of moves) {
    const step1 = applyChessMove(b, m, castle);
    const wMoves = chessLegalMoves(step1.board, 'w', step1.castle);
    let score;
    if (!wMoves.length) {
      score = isKingInCheck(step1.board, 'w') ? 99999 : 0;
    } else {
      let worstReply = Infinity;
      for (const wm of wMoves) {
        const step2 = applyChessMove(step1.board, wm, step1.castle);
        const s = evalChessForBlack(step2.board);
        if (s < worstReply) worstReply = s;
      }
      score = worstReply;
    }
    // Slight friendly jitter so every match feels organic and fun
    score += (Math.random() - 0.5) * 14;
    if (score > bestScore) {
      bestScore = score;
      bestMove = m;
    }
  }
  return bestMove;
}

function renderChess() {
  const ch = ensureChess();
  const files = 'abcdefgh';
  const kingInCheckPos = ch.inCheckSide ? findChessKing(ch.board, ch.inCheckSide) : null;
  const legalMap = new Map(ch.legalForSel.map((m) => [`${m.tr},${m.tc}`, m]));

  const squares = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = ch.board[r][c];
      const light = (r + c) % 2 === 0;
      const isSel = ch.sel && ch.sel[0] === r && ch.sel[1] === c;
      const isLast = ch.lastMove && ((ch.lastMove.fr === r && ch.lastMove.fc === c) || (ch.lastMove.tr === r && ch.lastMove.tc === c));
      const isLegal = legalMap.has(`${r},${c}`);
      const isCheckSq = kingInCheckPos && kingInCheckPos[0] === r && kingInCheckPos[1] === c;
      const cls = [
        'ch-sq',
        light ? 'light' : 'dark',
        isLast ? 'last' : '',
        isSel ? 'sel' : '',
        isCheckSq ? 'incheck' : '',
        isLegal ? (p ? 'legal cap' : 'legal') : '',
      ].filter(Boolean).join(' ');
      const pieceHtml = p ? `<span class="${chessSide(p) === 'w' ? 'ch-p-w' : 'ch-p-b'}">${CHESS_GLYPHS[p]}</span>` : '';
      const rankLbl = c === 0 ? `<span class="ch-coord r">${8 - r}</span>` : '';
      const fileLbl = r === 7 ? `<span class="ch-coord f">${files[c]}</span>` : '';
      squares.push(`<button class="${cls}" onclick="onChessSquare(${r},${c})">${rankLbl}${fileLbl}${pieceHtml}</button>`);
    }
  }

  return `
    <section class="card">
      <div class="ch">
        <span class="ico">${icon('game', 14)}</span>
        <span>Chess vs SoulMate · <b>${esc(ch.status)}</b></span>
        <span class="spacer"></span>
        <button class="btn sm" onclick="undoChess()" ${ch.history.length && !ch.busy ? '' : 'disabled'}>Undo</button>
        <button class="btn sm" onclick="resetChess()">New Game</button>
      </div>
      <div class="chess-wrap">
        <div class="chess-bar">
          <span>SoulMate (Black · Cyan)</span>
          <span class="chess-caps">${ch.capturedBySm.map((p) => CHESS_GLYPHS[p]).join('')}</span>
        </div>
        <div class="chess-board">${squares.join('')}</div>
        <div class="chess-bar">
          <span>You (White · Ivory)</span>
          <span class="chess-caps">${ch.capturedByYou.map((p) => CHESS_GLYPHS[p]).join('')}</span>
        </div>
      </div>
    </section>
  `;
}

function resetChess() {
  chill.chess = null;
  ensureChess();
  render();
  fetchGameReaction('Chess', 'chess_start');
}

function undoChess() {
  const ch = ensureChess();
  if (!ch.history.length || ch.busy) return;
  const prev = ch.history.pop();
  ch.board = prev.board;
  ch.castle = prev.castle;
  ch.capturedByYou = prev.capturedByYou;
  ch.capturedBySm = prev.capturedBySm;
  ch.lastMove = prev.lastMove;
  ch.turn = 'w';
  ch.sel = null;
  ch.legalForSel = [];
  ch.over = false;
  ch.inCheckSide = isKingInCheck(ch.board, 'w') ? 'w' : null;
  ch.status = ch.inCheckSide ? 'Check! Your turn (White)' : 'Your turn (White)';
  render();
}

async function onChessSquare(r, c) {
  const ch = ensureChess();
  if (ch.over || ch.busy || ch.turn !== 'w') return;

  const targetMove = ch.legalForSel.find((m) => m.tr === r && m.tc === c);
  if (targetMove) {
    // Save snapshot before your move so Undo restores cleanly
    ch.history.push({
      board: cloneChessBoard(ch.board),
      castle: { ...ch.castle },
      capturedByYou: [...ch.capturedByYou],
      capturedBySm: [...ch.capturedBySm],
      lastMove: ch.lastMove ? { ...ch.lastMove } : null,
    });
    if (ch.history.length > 30) ch.history.shift();

    const res = applyChessMove(ch.board, targetMove, ch.castle);
    ch.board = res.board;
    ch.castle = res.castle;
    if (res.captured) ch.capturedByYou.push(res.captured);
    ch.lastMove = targetMove;
    ch.sel = null;
    ch.legalForSel = [];

    const bInCheck = isKingInCheck(ch.board, 'b');
    const bMoves = chessLegalMoves(ch.board, 'b', ch.castle);
    ch.inCheckSide = bInCheck ? 'b' : null;

    if (!bMoves.length) {
      ch.over = true;
      ch.status = bInCheck ? 'Checkmate — You Win! 👑' : 'Stalemate — Draw 🤝';
      render();
      fetchGameReaction('Chess', bInCheck ? 'chess_user_win' : 'chess_draw');
      return;
    }

    ch.turn = 'b';
    ch.busy = true;
    ch.status = bInCheck ? 'Check! SoulMate is thinking…' : 'SoulMate is thinking…';
    render();

    if (bInCheck) fetchGameReaction('Chess', 'chess_check');
    else if (res.captured) fetchGameReaction('Chess', 'chess_user_capture');

    await wait(450);
    if (state.view !== 'chill' || chill.game !== 'chess') { ch.busy = false; return; }

    const aiMove = chooseChessAiMove(ch.board, ch.castle);
    if (aiMove) {
      const aiRes = applyChessMove(ch.board, aiMove, ch.castle);
      ch.board = aiRes.board;
      ch.castle = aiRes.castle;
      if (aiRes.captured) ch.capturedBySm.push(aiRes.captured);
      ch.lastMove = aiMove;

      const wInCheck = isKingInCheck(ch.board, 'w');
      const wMoves = chessLegalMoves(ch.board, 'w', ch.castle);
      ch.inCheckSide = wInCheck ? 'w' : null;
      ch.turn = 'w';
      ch.busy = false;

      if (!wMoves.length) {
        ch.over = true;
        ch.status = wInCheck ? 'Checkmate — SoulMate Wins! ♟️' : 'Stalemate — Draw 🤝';
        render();
        fetchGameReaction('Chess', wInCheck ? 'chess_ai_win' : 'chess_draw');
      } else {
        ch.status = wInCheck ? 'Check! Your turn (White)' : 'Your turn (White)';
        render();
        if (wInCheck) fetchGameReaction('Chess', 'chess_check');
        else if (aiRes.captured) fetchGameReaction('Chess', 'chess_ai_capture');
        else if (!res.captured && !bInCheck && Math.random() < 0.45) fetchGameReaction('Chess', 'chess_move');
      }
    } else {
      ch.busy = false;
      ch.turn = 'w';
      render();
    }
    return;
  }

  // Select a White piece
  const p = ch.board[r][c];
  if (chessSide(p) === 'w') {
    const allWhite = chessLegalMoves(ch.board, 'w', ch.castle);
    ch.sel = [r, c];
    ch.legalForSel = allWhite.filter((m) => m.fr === r && m.fc === c);
    render();
  } else {
    ch.sel = null;
    ch.legalForSel = [];
    render();
  }
}

/* ---- Game 5: Carrom vs SoulMate (2D Physics Board) ---- */

const CARROM_SZ = 460;
const CARROM_RIM = 28;
const CARROM_POCKETS = [
  { x: 48, y: 48 },
  { x: CARROM_SZ - 48, y: 48 },
  { x: 48, y: CARROM_SZ - 48 },
  { x: CARROM_SZ - 48, y: CARROM_SZ - 48 },
];
const CARROM_POCKET_R = 22;
const CARROM_YOU_Y = 368;
const CARROM_AI_Y = 92;

function createCarromCoins() {
  const cx = CARROM_SZ / 2;
  const cy = CARROM_SZ / 2;
  const coins = [{ id: 'q', type: 'queen', x: cx, y: cy, vx: 0, vy: 0, r: 11.5, potted: false }];
  // Inner ring of 6 alternating coins
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI) / 3;
    coins.push({
      id: `in-${i}`,
      type: i % 2 === 0 ? 'white' : 'black',
      x: cx + Math.cos(ang) * 24.5,
      y: cy + Math.sin(ang) * 24.5,
      vx: 0, vy: 0, r: 11.5, potted: false,
    });
  }
  // Outer ring of 6 alternating coins
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI) / 3 + Math.PI / 6;
    coins.push({
      id: `out-${i}`,
      type: i % 2 === 0 ? 'black' : 'white',
      x: cx + Math.cos(ang) * 47,
      y: cy + Math.sin(ang) * 47,
      vx: 0, vy: 0, r: 11.5, potted: false,
    });
  }
  return coins;
}

function ensureCarrom() {
  if (!chill.carrom) {
    chill.carrom = {
      coins: createCarromCoins(),
      striker: { x: CARROM_SZ / 2, y: CARROM_YOU_Y, vx: 0, vy: 0, r: 15, potted: false },
      turn: 'you', // 'you' | 'ai'
      moving: false,
      over: false,
      winner: null,
      scores: { you: 0, sm: 0 },
      queenOwner: null,
      sliderX: CARROM_SZ / 2,
      dragging: false,
      dragPos: null,
      aiAim: null,
      shotPotted: [],
      rafId: null,
      aiTimer: null,
    };
  }
  return chill.carrom;
}

function stopCarromLoop() {
  if (!chill.carrom) return;
  if (chill.carrom.rafId) {
    cancelAnimationFrame(chill.carrom.rafId);
    chill.carrom.rafId = null;
  }
  if (chill.carrom.aiTimer) {
    clearTimeout(chill.carrom.aiTimer);
    chill.carrom.aiTimer = null;
  }
  chill.carrom.dragging = false;
  chill.carrom.dragPos = null;
  chill.carrom.aiAim = null;
}

function placeStrikerSafe(c, desiredX, y) {
  const minX = 104, maxX = CARROM_SZ - 104;
  const clamped = Math.max(minX, Math.min(maxX, desiredX));
  const overlaps = (tx) => c.coins.some((k) => !k.potted && Math.hypot(k.x - tx, k.y - y) < k.r + c.striker.r + 2);

  let chosen = clamped;
  if (overlaps(chosen)) {
    for (let d = 6; d <= 260; d += 6) {
      if (clamped + d <= maxX && !overlaps(clamped + d)) { chosen = clamped + d; break; }
      if (clamped - d >= minX && !overlaps(clamped - d)) { chosen = clamped - d; break; }
    }
  }
  c.striker.x = chosen;
  c.striker.y = y;
  c.striker.vx = 0;
  c.striker.vy = 0;
  c.striker.potted = false;
  if (y === CARROM_YOU_Y) c.sliderX = Math.round(chosen);
}

function renderCarrom() {
  const c = ensureCarrom();
  const wLeft = c.coins.filter((k) => k.type === 'white' && !k.potted).length;
  const bLeft = c.coins.filter((k) => k.type === 'black' && !k.potted).length;
  const turnText = c.over
    ? (c.winner === 'you' ? '🏆 You Won!' : '🎯 SoulMate Won!')
    : c.moving ? 'Shot in play…'
    : c.turn === 'you' ? 'Your Turn (White)' : 'SoulMate Aiming (Black)…';

  return `
    <section class="card">
      <div class="ch">
        <span class="ico">${icon('game', 14)}</span>
        <span>Carrom vs SoulMate</span>
        <span class="spacer"></span>
        <button class="btn sm" onclick="resetCarrom()">New Board</button>
      </div>
      <div class="carrom-wrap">
        <div class="carrom-scores" id="carrom-scores">
          <span>⚪ You: <b id="cr-sc-you">${c.scores.you}</b> <small class="muted">(${wLeft} left)</small></span>
          <span class="pill-turn${c.turn === 'ai' ? ' ai' : ''}" id="cr-turn">${turnText}</span>
          <span>⚫ SoulMate: <b id="cr-sc-sm">${c.scores.sm}</b> <small class="muted">(${bLeft} left)</small></span>
        </div>
        <canvas id="carrom-canvas" class="carrom-canvas" width="${CARROM_SZ}" height="${CARROM_SZ}"></canvas>
        <div class="carrom-ctrl">
          <div class="carrom-slider-row">
            <span>Striker</span>
            <input type="range" id="carrom-slider" min="104" max="${CARROM_SZ - 104}" value="${Math.round(c.sliderX)}"
              oninput="slideCarromStriker(this.value)" ${c.turn !== 'you' || c.moving || c.over ? 'disabled' : ''}>
          </div>
          <div class="carrom-hint">Slide striker along your line, then <b>press &amp; pull back</b> on the board to aim and release to flick! Pocket White coins (+10) &amp; the Red Queen (+30).</div>
        </div>
      </div>
    </section>
  `;
}

function updateCarromHud() {
  const c = ensureCarrom();
  const wLeft = c.coins.filter((k) => k.type === 'white' && !k.potted).length;
  const bLeft = c.coins.filter((k) => k.type === 'black' && !k.potted).length;
  const scEl = $('carrom-scores');
  if (scEl) {
    const turnText = c.over
      ? (c.winner === 'you' ? '🏆 You Won!' : '🎯 SoulMate Won!')
      : c.moving ? 'Shot in play…'
      : c.turn === 'you' ? 'Your Turn (White)' : 'SoulMate Aiming (Black)…';
    scEl.innerHTML = `
      <span>⚪ You: <b>${c.scores.you}</b> <small class="muted">(${wLeft} left)</small></span>
      <span class="pill-turn${c.turn === 'ai' ? ' ai' : ''}">${turnText}</span>
      <span>⚫ SoulMate: <b>${c.scores.sm}</b> <small class="muted">(${bLeft} left)</small></span>`;
  }
  const sl = $('carrom-slider');
  if (sl) {
    sl.value = Math.round(c.sliderX);
    sl.disabled = c.turn !== 'you' || c.moving || c.over;
  }
}

function resetCarrom() {
  stopCarromLoop();
  chill.carrom = null;
  ensureCarrom();
  render();
  afterCarrom();
  fetchGameReaction('Carrom', 'carrom_start');
}

function slideCarromStriker(val) {
  const c = ensureCarrom();
  if (c.turn !== 'you' || c.moving || c.over) return;
  placeStrikerSafe(c, Number(val), CARROM_YOU_Y);
  drawCarrom();
}

function afterCarrom() {
  const canvas = $('carrom-canvas');
  if (!canvas) return;
  const c = ensureCarrom();

  const toBoard = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CARROM_SZ,
      y: ((e.clientY - rect.top) / rect.height) * CARROM_SZ,
    };
  };

  canvas.onpointerdown = (e) => {
    if (c.turn !== 'you' || c.moving || c.over) return;
    const pt = toBoard(e);
    c.dragging = true;
    c.dragPos = pt;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    drawCarrom();
  };

  canvas.onpointermove = (e) => {
    if (!c.dragging) return;
    c.dragPos = toBoard(e);
    drawCarrom();
  };

  const finishDrag = () => {
    if (!c.dragging) return;
    c.dragging = false;
    const pt = c.dragPos;
    c.dragPos = null;
    if (!pt || c.turn !== 'you' || c.moving || c.over) { drawCarrom(); return; }
    const dx = c.striker.x - pt.x;
    const dy = c.striker.y - pt.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 12) { drawCarrom(); return; }
    const power = Math.min(dist, 130) / 130;
    const speed = 4 + power * 19;
    c.striker.vx = (dx / dist) * speed;
    c.striker.vy = (dy / dist) * speed;
    startCarromShot();
  };

  canvas.onpointerup = finishDrag;
  canvas.onpointercancel = () => { c.dragging = false; c.dragPos = null; drawCarrom(); };

  drawCarrom();
  if (c.moving && !c.rafId) tickCarrom();
  if (!c.moving && !c.over && c.turn === 'ai' && !c.aiTimer) scheduleCarromAi();
}

function startCarromShot() {
  const c = ensureCarrom();
  c.moving = true;
  c.shotPotted = [];
  c.aiAim = null;
  updateCarromHud();
  tickCarrom();
}

function tickCarrom() {
  const c = ensureCarrom();
  if (state.view !== 'chill' || chill.game !== 'carrom') { stopCarromLoop(); return; }

  const bodies = [...c.coins.filter((k) => !k.potted)];
  if (!c.striker.potted) bodies.push(c.striker);

  const subSteps = 4;
  const minB = CARROM_RIM;
  const maxB = CARROM_SZ - CARROM_RIM;

  for (let s = 0; s < subSteps; s++) {
    for (const b of bodies) {
      if (b.potted) continue;
      b.x += b.vx / subSteps;
      b.y += b.vy / subSteps;

      // Wall collisions
      if (b.x - b.r < minB) { b.x = minB + b.r; b.vx = Math.abs(b.vx) * 0.82; }
      if (b.x + b.r > maxB) { b.x = maxB - b.r; b.vx = -Math.abs(b.vx) * 0.82; }
      if (b.y - b.r < minB) { b.y = minB + b.r; b.vy = Math.abs(b.vy) * 0.82; }
      if (b.y + b.r > maxB) { b.y = maxB - b.r; b.vy = -Math.abs(b.vy) * 0.82; }

      // Pocket checks
      for (const pk of CARROM_POCKETS) {
        if (Math.hypot(b.x - pk.x, b.y - pk.y) < CARROM_POCKET_R - 2) {
          b.potted = true;
          b.vx = 0;
          b.vy = 0;
          c.shotPotted.push(b === c.striker ? 'striker' : b.type);
          break;
        }
      }
    }

    // Circle-circle elastic collisions
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      if (a.potted) continue;
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        if (b.potted) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = a.r + b.r;
        if (dist > 0 && dist < minDist) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minDist - dist;
          const mA = a === c.striker ? 1.55 : 1.0;
          const mB = b === c.striker ? 1.55 : 1.0;
          const totalInv = 1 / mA + 1 / mB;

          a.x -= nx * overlap * ((1 / mA) / totalInv);
          a.y -= ny * overlap * ((1 / mA) / totalInv);
          b.x += nx * overlap * ((1 / mB) / totalInv);
          b.y += ny * overlap * ((1 / mB) / totalInv);

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const velAlong = rvx * nx + rvy * ny;
          if (velAlong < 0) {
            const restitution = 0.9;
            const imp = (-(1 + restitution) * velAlong) / totalInv;
            a.vx -= (imp / mA) * nx;
            a.vy -= (imp / mA) * ny;
            b.vx += (imp / mB) * nx;
            b.vy += (imp / mB) * ny;
          }
        }
      }
    }
  }

  // Smooth wooden board friction
  let maxSpd = 0;
  for (const b of bodies) {
    if (b.potted) continue;
    b.vx *= 0.985;
    b.vy *= 0.985;
    const spd = Math.hypot(b.vx, b.vy);
    if (spd < 0.09) { b.vx = 0; b.vy = 0; }
    else if (spd > maxSpd) maxSpd = spd;
  }

  drawCarrom();

  if (maxSpd > 0) {
    c.rafId = requestAnimationFrame(tickCarrom);
  } else {
    c.rafId = null;
    c.moving = false;
    resolveCarromShot();
  }
}

function resolveCarromShot() {
  const c = ensureCarrom();
  const shooter = c.turn;
  const potted = c.shotPotted;
  const foul = potted.includes('striker');
  const pottedWhite = potted.filter((t) => t === 'white').length;
  const pottedBlack = potted.filter((t) => t === 'black').length;
  const pottedQueen = potted.includes('queen');

  if (pottedWhite) c.scores.you += pottedWhite * 10;
  if (pottedBlack) c.scores.sm += pottedBlack * 10;
  if (pottedQueen) {
    if (shooter === 'you') { c.scores.you += 30; c.queenOwner = 'you'; }
    else { c.scores.sm += 30; c.queenOwner = 'sm'; }
  }
  if (foul) {
    if (shooter === 'you') c.scores.you = Math.max(0, c.scores.you - 5);
    else c.scores.sm = Math.max(0, c.scores.sm - 5);
  }

  const wLeft = c.coins.filter((k) => k.type === 'white' && !k.potted).length;
  const bLeft = c.coins.filter((k) => k.type === 'black' && !k.potted).length;

  if (wLeft === 0 || bLeft === 0) {
    c.over = true;
    c.winner = wLeft === 0 ? 'you' : 'ai';
    updateCarromHud();
    drawCarrom();
    fetchGameReaction('Carrom', c.winner === 'you' ? 'carrom_user_win' : 'carrom_ai_win');
    return;
  }

  const ownPotted = shooter === 'you' ? (pottedWhite > 0 || pottedQueen) : (pottedBlack > 0 || pottedQueen);
  const keepTurn = !foul && ownPotted;
  c.turn = keepTurn ? shooter : (shooter === 'you' ? 'ai' : 'you');

  placeStrikerSafe(c, c.turn === 'you' ? c.sliderX : CARROM_SZ / 2, c.turn === 'you' ? CARROM_YOU_Y : CARROM_AI_Y);
  updateCarromHud();
  drawCarrom();

  if (foul) fetchGameReaction('Carrom', 'carrom_foul');
  else if (pottedQueen) fetchGameReaction('Carrom', 'carrom_pot_queen');
  else if (shooter === 'you' && pottedWhite > 0) fetchGameReaction('Carrom', 'carrom_pot_you');
  else if (shooter === 'ai' && pottedBlack > 0) fetchGameReaction('Carrom', 'carrom_pot_ai');
  else if (shooter === 'you' && Math.random() < 0.4) fetchGameReaction('Carrom', 'carrom_miss');

  if (c.turn === 'ai') scheduleCarromAi();
}

function scheduleCarromAi() {
  const c = ensureCarrom();
  clearTimeout(c.aiTimer);
  c.aiTimer = setTimeout(() => {
    c.aiTimer = null;
    if (state.view !== 'chill' || chill.game !== 'carrom' || c.over || c.moving || c.turn !== 'ai') return;

    const targets = c.coins.filter((k) => !k.potted && (k.type === 'black' || k.type === 'queen'));
    if (!targets.length) return;

    // Pick best coin + pocket shot aligned from top baseline
    let best = null;
    for (const coin of targets) {
      for (const pk of CARROM_POCKETS) {
        const dP = Math.hypot(pk.x - coin.x, pk.y - coin.y);
        if (dP < 5) continue;
        const ux = (pk.x - coin.x) / dP;
        const uy = (pk.y - coin.y) / dP;
        // Ghost impact point behind the coin
        const gx = coin.x - ux * (coin.r + c.striker.r - 1);
        const gy = coin.y - uy * (coin.r + c.striker.r - 1);

        // Intersect ray from ghost back to top baseline y = CARROM_AI_Y
        let sx = gx;
        if (Math.abs(uy) > 0.15) {
          const t = (CARROM_AI_Y - gy) / uy;
          if (t < 0) sx = gx + ux * t;
        }
        sx = Math.max(104, Math.min(CARROM_SZ - 104, sx));
        const dx = gx - sx;
        const dy = gy - CARROM_AI_Y;
        const dS = Math.hypot(dx, dy);
        if (dS < 18) continue;
        const align = (dx / dS) * ux + (dy / dS) * uy;
        const priority = align * 100 - dP * 0.15 + (coin.type === 'queen' ? 18 : 0);
        if (!best || priority > best.priority) {
          best = { sx, gx, gy, dS, dP, priority };
        }
      }
    }

    if (!best) {
      const t = targets[0];
      best = { sx: Math.max(104, Math.min(CARROM_SZ - 104, t.x)), gx: t.x, gy: t.y, dS: 150, dP: 150 };
    }

    placeStrikerSafe(c, best.sx, CARROM_AI_Y);
    const angle = Math.atan2(best.gy - c.striker.y, best.gx - c.striker.x) + (Math.random() - 0.5) * 0.07;
    const speed = Math.max(10, Math.min(18.5, 9 + (best.dS + best.dP) * 0.022));
    c.aiAim = { tx: c.striker.x + Math.cos(angle) * 140, ty: c.striker.y + Math.sin(angle) * 140 };
    drawCarrom();

    c.aiTimer = setTimeout(() => {
      c.aiTimer = null;
      if (state.view !== 'chill' || chill.game !== 'carrom' || c.over || c.moving || c.turn !== 'ai') return;
      c.striker.vx = Math.cos(angle) * speed;
      c.striker.vy = Math.sin(angle) * speed;
      startCarromShot();
    }, 620);
  }, 500);
}

function drawCarrom() {
  const canvas = $('carrom-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const c = ensureCarrom();
  const S = CARROM_SZ;
  const R = CARROM_RIM;

  // Outer warm wooden frame
  const wood = ctx.createLinearGradient(0, 0, S, S);
  wood.addColorStop(0, '#4E2C17');
  wood.addColorStop(0.5, '#3A1F0F');
  wood.addColorStop(1, '#291509');
  ctx.fillStyle = wood;
  ctx.fillRect(0, 0, S, S);

  // Inner cream playing wood surface
  const surf = ctx.createRadialGradient(S / 2, S / 2, 20, S / 2, S / 2, S * 0.65);
  surf.addColorStop(0, '#F5E4C3');
  surf.addColorStop(1, '#E2C693');
  ctx.fillStyle = surf;
  ctx.fillRect(R, R, S - R * 2, S - R * 2);

  // Subtle inner rim shadow
  ctx.strokeStyle = 'rgba(42, 20, 8, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(R + 1.5, R + 1.5, S - R * 2 - 3, S - R * 2 - 3);

  // Diagonal foul arrows
  ctx.strokeStyle = 'rgba(72, 38, 18, 0.35)';
  ctx.lineWidth = 1.6;
  for (const pk of CARROM_POCKETS) {
    const sx = pk.x < S / 2 ? pk.x + 28 : pk.x - 28;
    const sy = pk.y < S / 2 ? pk.y + 28 : pk.y - 28;
    const ex = pk.x < S / 2 ? S / 2 - 66 : S / 2 + 66;
    const ey = pk.y < S / 2 ? S / 2 - 66 : S / 2 + 66;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }

  // Center rose circles
  ctx.strokeStyle = 'rgba(139, 38, 38, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(S / 2, S / 2, 62, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(S / 2, S / 2, 54, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(185, 28, 28, 0.16)';
  ctx.beginPath(); ctx.arc(S / 2, S / 2, 16, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#B91C1C';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Baselines (Top & Bottom + Left & Right decorative)
  const drawBaseline = (y) => {
    ctx.strokeStyle = 'rgba(55, 28, 12, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(104, y - 10); ctx.lineTo(S - 104, y - 10);
    ctx.moveTo(104, y + 10); ctx.lineTo(S - 104, y + 10);
    ctx.stroke();
    for (const ex of [104, S - 104]) {
      ctx.beginPath(); ctx.arc(ex, y, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#DC2626'; ctx.fill();
      ctx.strokeStyle = '#451A03'; ctx.lineWidth = 1.4; ctx.stroke();
    }
  };
  drawBaseline(CARROM_YOU_Y);
  drawBaseline(CARROM_AI_Y);

  // Corner Pockets
  for (const pk of CARROM_POCKETS) {
    ctx.beginPath();
    ctx.arc(pk.x, pk.y, CARROM_POCKET_R, 0, Math.PI * 2);
    ctx.fillStyle = '#120A06';
    ctx.fill();
    ctx.strokeStyle = 'rgba(217, 168, 108, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Draw Coins
  for (const k of c.coins) {
    if (k.potted) continue;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.beginPath();
    ctx.arc(k.x, k.y, k.r, 0, Math.PI * 2);
    if (k.type === 'queen') {
      ctx.fillStyle = '#E11D48';
      ctx.fill();
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath(); ctx.arc(k.x, k.y, 4.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();
    } else if (k.type === 'white') {
      ctx.fillStyle = '#FFFDF7';
      ctx.fill();
      ctx.strokeStyle = '#A88B5E';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.beginPath(); ctx.arc(k.x, k.y, 6, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(168,139,94,0.45)'; ctx.lineWidth = 1; ctx.stroke();
    } else {
      ctx.fillStyle = '#1E293B';
      ctx.fill();
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.beginPath(); ctx.arc(k.x, k.y, 5.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(148,163,184,0.45)'; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.restore();
  }

  // Aiming guide (User slingshot pull)
  if (c.dragging && c.dragPos && !c.striker.potted) {
    const dx = c.striker.x - c.dragPos.x;
    const dy = c.striker.y - c.dragPos.y;
    const dist = Math.hypot(dx, dy);
    if (dist >= 12) {
      const power = Math.min(dist, 130) / 130;
      const aimLen = 65 + power * 185;
      const ux = dx / dist;
      const uy = dy / dist;

      // Pull-back power ring around striker
      ctx.beginPath();
      ctx.arc(c.striker.x, c.striker.y, 20 + power * 28, 0, Math.PI * 2);
      ctx.strokeStyle = power > 0.78 ? 'rgba(239,68,68,0.65)' : power > 0.45 ? 'rgba(250,204,21,0.65)' : 'rgba(34,211,238,0.65)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Forward dashed aim line
      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle = '#0E7490';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(c.striker.x, c.striker.y);
      ctx.lineTo(c.striker.x + ux * aimLen, c.striker.y + uy * aimLen);
      ctx.stroke();
      ctx.restore();

      // Pull-back rubber line
      ctx.strokeStyle = 'rgba(14, 116, 144, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(c.striker.x, c.striker.y);
      ctx.lineTo(c.striker.x - ux * Math.min(dist, 130), c.striker.y - uy * Math.min(dist, 130));
      ctx.stroke();
    }
  }

  // SoulMate AI aim preview
  if (c.aiAim && !c.striker.potted) {
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.75)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(c.striker.x, c.striker.y);
    ctx.lineTo(c.aiAim.tx, c.aiAim.ty);
    ctx.stroke();
    ctx.restore();
  }

  // Draw Striker
  if (!c.striker.potted) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.42)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.beginPath();
    ctx.arc(c.striker.x, c.striker.y, c.striker.r, 0, Math.PI * 2);
    ctx.fillStyle = c.turn === 'you' ? '#CFFAFE' : '#FEF3C7';
    ctx.fill();
    ctx.strokeStyle = c.turn === 'you' ? '#0891B2' : '#D97706';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c.striker.x, c.striker.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = c.turn === 'you' ? '#06B6D4' : '#F59E0B';
    ctx.fill();
    ctx.restore();
  }
}

/* ---- Watch Instagram Reels & YouTube Shorts Together ---- */

function currentWatchReel() {
  return chill.watch.customReel || CURATED_REELS[chill.watch.idx % CURATED_REELS.length];
}

function parseReelOrShortUrl(raw) {
  const url = String(raw || '').trim();
  if (!url) return null;

  // YouTube Shorts / watch / youtu.be
  const ytMatch = url.match(/(?:youtube\.com\/(?:shorts\/|watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,20})/i);
  if (ytMatch) {
    const id = ytMatch[1];
    return {
      id: 'yt-' + id,
      platform: 'YouTube Shorts',
      category: 'custom',
      title: 'Watching your YouTube Short together',
      embedUrl: `https://www.youtube.com/embed/${id}?rel=0&playsinline=1`,
      openUrl: url,
    };
  }

  // Instagram Reels / Posts
  const igMatch = url.match(/instagram\.com\/(?:reel|reels|p)\/([A-Za-z0-9_-]+)/i);
  if (igMatch) {
    const code = igMatch[1];
    return {
      id: 'ig-' + code,
      platform: 'Instagram Reels',
      category: 'custom',
      title: 'Watching your Instagram Reel together',
      embedUrl: `https://www.instagram.com/reel/${code}/embed/`,
      openUrl: url,
    };
  }

  return null;
}

/* ---- Live Screen Share with SoulMate (Gemini Live Style) ---- */

const screenShare = {
  active: false,
  mode: null, // 'watch' | 'live'
  kind: 'display', // 'display' | 'camera' | 'snapshot'
  stream: null,
  snapshotBase64: null,
  autoReact: true,
  pollId: null,
  lastSig: null,
  lastReactAt: 0,
  busy: false,
};

function captureScreenFrame(videoEl, maxWidth = 640) {
  if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight) return null;
  const scale = Math.min(1, maxWidth / videoEl.videoWidth);
  const w = Math.max(160, Math.round(videoEl.videoWidth * scale));
  const h = Math.max(120, Math.round(videoEl.videoHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(videoEl, 0, 0, w, h);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.68);
  return dataUrl.includes(',') ? dataUrl.split(',')[1] : null;
}

function frameSignature(videoEl) {
  if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight) return null;
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 24;
  const ctx = c.getContext('2d');
  ctx.drawImage(videoEl, 0, 0, 24, 24);
  const px = ctx.getImageData(0, 0, 24, 24).data;
  const out = [];
  for (let i = 0; i < px.length; i += 4) out.push((px[i] + px[i + 1] + px[i + 2]) / 3);
  return out;
}

function sigDiff(a, b) {
  if (!a || !b || a.length !== b.length) return 100;
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
  return sum / a.length;
}

function attachScreenStream() {
  if (!screenShare.active || !screenShare.stream) return;
  const vid = screenShare.mode === 'live' ? $('live-screen-video') : $('watch-screen-video');
  if (vid && vid.srcObject !== screenShare.stream) {
    vid.srcObject = screenShare.stream;
    vid.play().catch(() => {});
  }
}

async function startScreenShare(mode = 'watch') {
  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getDisplayMedia !== 'function') {
    if (mode === 'live') {
      openLiveShareFallbackPicker();
    } else {
      toast('Direct screen share needs Chrome/Edge on localhost or HTTPS. Tap "Share Reel Snapshot"!');
    }
    return false;
  }

  stopScreenShare(false);
  // Pause speech recognition briefly while OS screen-picker dialog is open
  if (mode === 'live') stopLiveRecognition();

  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: false,
    });
    screenShare.active = true;
    screenShare.mode = mode;
    screenShare.kind = 'display';
    screenShare.stream = stream;
    screenShare.snapshotBase64 = null;
    screenShare.lastSig = null;
    screenShare.lastReactAt = Date.now();

    const track = stream.getVideoTracks()[0];
    if (track) {
      track.onended = () => stopScreenShare(true);
    }

    if (mode === 'watch') {
      render();
      setTimeout(() => {
        attachScreenStream();
        reactToSharedScreen('start');
      }, 150);

      screenShare.pollId = setInterval(() => {
        if (!screenShare.active || screenShare.mode !== 'watch' || !screenShare.autoReact || screenShare.busy) return;
        const vid = $('watch-screen-video');
        const sig = frameSignature(vid);
        if (!sig) return;
        const delta = sigDiff(screenShare.lastSig, sig);
        const elapsed = Date.now() - screenShare.lastReactAt;
        if ((delta > 16 && elapsed > 5500) || elapsed > 16000) {
          screenShare.lastSig = sig;
          reactToSharedScreen('newReel');
        }
      }, 3500);
    } else if (mode === 'live') {
      showLiveScreenPreview('display');
      attachScreenStream();
      toast('Screen shared with SoulMate!');
      reactToLiveScreenNow('start');

      // Auto-react in Live Call when user scrolls to a new Reel on their shared screen
      screenShare.pollId = setInterval(() => {
        if (!liveCall.open || !screenShare.active || screenShare.mode !== 'live' || screenShare.busy || liveCall.busy || liveCall.phase === 'speaking') return;
        const vid = $('live-screen-video');
        const sig = frameSignature(vid);
        if (!sig) return;
        const delta = sigDiff(screenShare.lastSig, sig);
        const elapsed = Date.now() - screenShare.lastReactAt;
        if (delta > 18 && elapsed > 8000) {
          screenShare.lastSig = sig;
          reactToLiveScreenNow('newReel');
        }
      }, 4000);
    }
    return true;
  } catch (err) {
    const msg = err?.name === 'NotAllowedError'
      ? 'Screen share permission was cancelled'
      : `Screen share unavailable (${err?.name || 'error'}) — try sharing a Reel snapshot or camera!`;
    toast(msg);
    if (mode === 'live') {
      if (err?.name !== 'NotAllowedError') openLiveShareFallbackPicker();
      else if (liveCall.open && !liveCall.muted) startLiveListening();
    }
    return false;
  }
}

function showLiveScreenPreview(kind, imgDataUrl = null) {
  const overlay = $('live-call-overlay');
  const pip = $('live-screen-pip');
  const vid = $('live-screen-video');
  const img = $('live-screen-img');
  const tag = $('live-pip-tag');
  if (overlay) overlay.classList.add('has-screen');
  if (pip) pip.style.display = 'block';
  $('live-btn-screen')?.classList.add('active');
  if (kind === 'snapshot' && imgDataUrl) {
    if (vid) vid.style.display = 'none';
    if (img) { img.src = imgDataUrl; img.style.display = 'block'; }
    if (tag) tag.textContent = '● SoulMate sees your snapshot';
  } else {
    if (img) img.style.display = 'none';
    if (vid) vid.style.display = 'block';
    if (tag) tag.textContent = kind === 'camera' ? '● Live camera shared' : '● SoulMate sees your screen';
  }
}

function openLiveShareFallbackPicker() {
  showModal('Share with SoulMate', `
    <p class="muted" style="margin-bottom:14px;line-height:1.5">
      Direct tab screen-sharing requires desktop Chrome/Edge on <b>localhost</b> or <b>HTTPS</b>. You can share with SoulMate right now using:
    </p>
    <div style="display:flex;flex-direction:column;gap:10px">
      <button class="btn primary wide" onclick="closeModal(); $('live-snap-input')?.click()">📷 Share Reel Screenshot / Photo</button>
      <button class="btn wide" onclick="closeModal(); startLiveCameraShare()">📹 Share Live Camera</button>
    </div>
  `);
}

async function startLiveCameraShare() {
  if (!navigator.mediaDevices?.getUserMedia) {
    toast('Camera access unavailable — try sharing a photo snapshot instead');
    return;
  }
  stopScreenShare(false);
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' },
      audio: false,
    });
    screenShare.active = true;
    screenShare.mode = 'live';
    screenShare.kind = 'camera';
    screenShare.stream = stream;
    screenShare.snapshotBase64 = null;
    screenShare.lastReactAt = Date.now();
    showLiveScreenPreview('camera');
    attachScreenStream();
    toast('Live camera shared with SoulMate!');
    reactToLiveScreenNow('start');
  } catch {
    toast('Camera permission denied — you can share a screenshot photo instead');
  }
}

async function onLiveSnapshotSelected(inputEl) {
  const file = inputEl?.files?.[0];
  if (!file) return;
  inputEl.value = '';
  try {
    const doc = await compressImageFile(file, 800);
    const b64 = doc.dataUrl.includes(',') ? doc.dataUrl.split(',')[1] : null;
    if (!b64) return;
    stopScreenShare(false);
    screenShare.active = true;
    screenShare.mode = 'live';
    screenShare.kind = 'snapshot';
    screenShare.snapshotBase64 = b64;
    showLiveScreenPreview('snapshot', doc.dataUrl);
    reactToLiveScreenNow('react');
  } catch {
    toast('Could not load that photo');
  }
}

async function reactToLiveScreenNow(event = 'react') {
  if (!liveCall.open || screenShare.busy) return;
  screenShare.busy = true;
  screenShare.lastReactAt = Date.now();
  stopLiveRecognition();
  setLivePhase('thinking', 'SoulMate is looking at your screen…');

  try {
    const imageBase64 = screenShare.snapshotBase64 || captureScreenFrame($('live-screen-video'));
    const res = await api('/chat/screen-react', {
      method: 'POST',
      body: { imageBase64, mimeType: 'image/jpeg', event },
    });
    if (!liveCall.open) return;
    appendLiveCaption('SoulMate', res.reply);
    setLivePhase('speaking', 'Tap the orb to talk about what is on screen');
    speakText(res.spokenText || res.reply, res.lang || state.user?.lang, () => {
      if (liveCall.open && !liveCall.muted && !liveCall.busy) startLiveListening();
    });
  } catch (err) {
    toast(err.message);
    if (liveCall.open && !liveCall.muted) startLiveListening();
  } finally {
    screenShare.busy = false;
  }
}

function stopScreenShare(shouldRender = true) {
  clearInterval(screenShare.pollId);
  screenShare.pollId = null;
  const prevMode = screenShare.mode;
  if (screenShare.stream) {
    screenShare.stream.getTracks().forEach((t) => {
      t.onended = null;
      t.stop();
    });
    screenShare.stream = null;
  }
  screenShare.active = false;
  screenShare.mode = null;
  screenShare.snapshotBase64 = null;
  screenShare.lastSig = null;

  if (prevMode === 'live') {
    const overlay = $('live-call-overlay');
    if (overlay) overlay.classList.remove('has-screen');
    const pip = $('live-screen-pip');
    if (pip) pip.style.display = 'none';
    const vid = $('live-screen-video');
    if (vid) vid.srcObject = null;
    $('live-btn-screen')?.classList.remove('active');
  } else if (shouldRender && state.view === 'chill') {
    render();
  }
}

async function toggleLiveScreenShare() {
  if (screenShare.active && screenShare.mode === 'live') {
    stopScreenShare(false);
    toast('Screen sharing stopped');
  } else {
    await startScreenShare('live');
  }
}

function toggleScreenAutoReact() {
  screenShare.autoReact = !screenShare.autoReact;
  render();
  setTimeout(attachScreenStream, 80);
}

async function reactToSharedScreen(event = 'react', comment = '') {
  if (screenShare.busy) return;
  screenShare.busy = true;
  screenShare.lastReactAt = Date.now();
  try {
    const vid = $('watch-screen-video');
    const imageBase64 = captureScreenFrame(vid);
    const res = await api('/chat/screen-react', {
      method: 'POST',
      body: { imageBase64, mimeType: 'image/jpeg', event, comment },
    });
    appendWatchMsg('SoulMate', res.reply);
    if (chill.watch.speakReactions) {
      speakText(res.spokenText || res.reply, res.lang || state.user?.lang);
    }
  } catch (err) {
    toast(err.message);
  } finally {
    screenShare.busy = false;
  }
}

async function shareReelSnapshot(inputEl) {
  const file = inputEl?.files?.[0];
  if (!file) return;
  inputEl.value = '';
  const reader = new FileReader();
  reader.onload = async () => {
    const dataUrl = String(reader.result || '');
    const imageBase64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : null;
    if (!imageBase64) return;
    appendWatchMsg('You', '📷 Shared a Reel snapshot with SoulMate');
    try {
      const res = await api('/chat/screen-react', {
        method: 'POST',
        body: { imageBase64, mimeType: file.type || 'image/jpeg', event: 'react' },
      });
      appendWatchMsg('SoulMate', res.reply);
      if (chill.watch.speakReactions) {
        speakText(res.spokenText || res.reply, res.lang || state.user?.lang);
      }
    } catch (err) { toast(err.message); }
  };
  reader.readAsDataURL(file);
}

function renderWatchSection() {
  const reel = currentWatchReel();
  const isSharing = screenShare.active && screenShare.mode === 'watch';
  return `
    <section class="screen-banner${isSharing ? ' live' : ''}">
      <div style="flex:1 1 280px">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <b style="font-size:15px">Watch Reels with Screen Share</b>
          <span class="badge" style="margin-left:0">Powered by Google</span>
          ${isSharing ? '<span class="screen-pill"><i class="sdot"></i>SoulMate sees your screen</span>' : ''}
        </div>
        <div class="muted" style="margin-top:4px">
          ${isSharing
            ? 'Open Instagram Reels or YouTube Shorts on your shared tab — SoulMate watches along and reacts like a friend!'
            : 'Allow SoulMate to view your screen (just like Google Gemini Live) so you can scroll Instagram Reels or YouTube Shorts together and laugh.'}
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
        ${isSharing
          ? `<button class="btn sm primary" onclick="reactToSharedScreen('react')">👀 React to this!</button>
             <button class="btn sm" onclick="toggleScreenAutoReact()">${screenShare.autoReact ? 'Auto-React: ON' : 'Auto-React: OFF'}</button>
             <button class="btn sm danger" onclick="stopScreenShare(true)">⏹ Stop Sharing</button>`
          : `<button class="btn primary" onclick="startScreenShare('watch')">${icon('screen', 16)} Allow SoulMate to Watch My Screen</button>
             <label class="btn sm" style="cursor:pointer">📷 Share Reel Snapshot<input type="file" accept="image/*" style="display:none" onchange="shareReelSnapshot(this)"></label>`}
      </div>
    </section>

    <section class="card" style="margin-bottom:14px">
      <div class="ch"><span class="ico">${icon('reel', 14)}</span><span>Or paste any Instagram Reel / YouTube Short link</span></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <input class="input" id="watch-url" placeholder="https://www.instagram.com/reel/... or https://youtube.com/shorts/..." style="flex:1 1 240px">
        <button class="btn primary sm" onclick="loadCustomReel()">Watch with SoulMate</button>
        ${chill.watch.customReel ? '<button class="btn sm" onclick="clearCustomReel()">Back to curated</button>' : ''}
      </div>
    </section>

    <div class="watch-layout">
      <div class="watch-player-col">
        <div class="reel-frame">
          ${isSharing
            ? '<video id="watch-screen-video" class="screen-video" autoplay muted playsinline></video>'
            : `<iframe src="${esc(reel.embedUrl)}" title="${esc(reel.title)}"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowfullscreen></iframe>`}
        </div>
        ${isSharing
          ? `<div class="muted" style="text-align:center;margin-top:8px">Live preview of your shared screen · SoulMate reacts as you scroll</div>`
          : `<div style="display:flex;align-items:center;justify-content:space-between;margin-top:10px;gap:8px">
              <button class="btn sm" onclick="stepReel(-1)">← Prev</button>
              <a class="link" href="${esc(reel.openUrl)}" target="_blank" rel="noopener">Open in ${esc(reel.platform)} ↗</a>
              <button class="btn sm primary" onclick="stepReel(1)">Next Reel →</button>
            </div>`}
      </div>

      <section class="card watch-side">
        <div class="ch">
          <span class="ico">${icon('chat', 14)}</span>
          <span>SoulMate is watching with you</span>
          <span class="spacer"></span>
          <button class="btn sm" onclick="toggleWatchVoice()">${chill.watch.speakReactions ? '🔊 Voice On' : '🔇 Voice Off'}</button>
        </div>
        <div style="font-size:14px;font-weight:600">${isSharing ? 'Live Shared Screen · Instagram / YouTube' : esc(reel.title)}</div>
        <div class="muted" style="margin-top:2px">${isSharing ? 'Scroll Reels & SoulMate reacts automatically' : `${esc(reel.platform)} · Tap a reaction and SoulMate reacts with you`}</div>

        <div class="react-row">
          <button class="react-chip" onclick="reactToReel('funny','😂 Funny')">😂 Funny</button>
          <button class="react-chip" onclick="reactToReel('wholesome','🥺 Wholesome')">🥺 Wholesome</button>
          <button class="react-chip" onclick="reactToReel('crazy','🤯 Crazy')">🤯 Crazy</button>
          <button class="react-chip" onclick="reactToReel('relatable','❤️ Relatable')">❤️ Relatable</button>
        </div>

        <div class="watch-feed" id="watch-feed">
          ${chill.watch.feed.map((m) => `<div class="w-msg ${m.who === 'You' ? 'me' : 'ai'}"><b>${esc(m.who)}:</b> ${esc(m.text)}</div>`).join('')}
        </div>

        <div style="display:flex;gap:8px;margin-top:12px">
          <input class="input" id="watch-comment" placeholder="Say something about this reel…" onkeydown="if(event.key==='Enter')commentOnReel()">
          <button class="btn sm primary" onclick="commentOnReel()">Send</button>
        </div>
      </section>
    </div>
  `;
}

function afterChill() {
  const wf = $('watch-feed');
  if (wf) wf.scrollTop = wf.scrollHeight;
  if (screenShare.active && screenShare.mode === 'watch') attachScreenStream();
  if (chill.tab === 'games' && chill.game === 'carrom') afterCarrom();
}

function appendWatchMsg(who, text) {
  chill.watch.feed.push({ who, text });
  if (chill.watch.feed.length > 14) chill.watch.feed.shift();
  const wf = $('watch-feed');
  if (!wf) return;
  wf.insertAdjacentHTML('beforeend', `<div class="w-msg ${who === 'You' ? 'me' : 'ai'}"><b>${esc(who)}:</b> ${esc(text)}</div>`);
  wf.scrollTop = wf.scrollHeight;
}

async function askWatchReaction(payload) {
  try {
    const res = await api('/chat/watch-react', { method: 'POST', body: payload });
    appendWatchMsg('SoulMate', res.reply);
    if (chill.watch.speakReactions) {
      speakText(res.spokenText || res.reply, res.lang || state.user?.lang);
    }
  } catch (err) { toast(err.message); }
}

function toggleWatchVoice() {
  chill.watch.speakReactions = !chill.watch.speakReactions;
  if (!chill.watch.speakReactions) stopSpeaking();
  render();
}

function stepReel(delta) {
  chill.watch.customReel = null;
  chill.watch.idx = (chill.watch.idx + delta + CURATED_REELS.length) % CURATED_REELS.length;
  render();
  const reel = currentWatchReel();
  askWatchReaction({ title: reel.title, category: reel.category, platform: reel.platform });
}

function loadCustomReel() {
  const raw = $('watch-url')?.value.trim();
  const parsed = parseReelOrShortUrl(raw);
  if (!parsed) {
    toast('Paste a valid Instagram Reel or YouTube Shorts link');
    return;
  }
  chill.watch.customReel = parsed;
  render();
  askWatchReaction({ title: parsed.title, category: 'custom', platform: parsed.platform });
}

function clearCustomReel() {
  chill.watch.customReel = null;
  render();
}

function reactToReel(key, label) {
  appendWatchMsg('You', label);
  if (screenShare.active && screenShare.mode === 'watch') {
    reactToSharedScreen('react', `I reacted ${label} to what is on my screen!`);
  } else {
    const reel = currentWatchReel();
    askWatchReaction({ title: reel.title, category: reel.category, reaction: key, platform: reel.platform });
  }
}

function commentOnReel() {
  const inp = $('watch-comment');
  const text = (inp?.value || '').trim();
  if (!text) return;
  inp.value = '';
  appendWatchMsg('You', text);
  if (screenShare.active && screenShare.mode === 'watch') {
    reactToSharedScreen('react', text);
  } else {
    const reel = currentWatchReel();
    askWatchReaction({ title: reel.title, category: reel.category, comment: text, platform: reel.platform });
  }
}

/* ---------------- live camera emotion detection ---------------- */

const EMO_ICONS = {
  happy: '😊', calm: '😌', neutral: '🙂', tired: '😴', stressed: '😟', sad: '😔', anxious: '😰',
};

const camEmo = {
  active: false,
  mode: null, // 'mood' | 'live'
  stream: null,
  pollId: null,
  busy: false,
  last: null, // { emotion, label, score, reply, vision }
};

function sampleVideoVisualMetrics(videoEl) {
  if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight) return { brightness: 0.5, contrast: 0.25 };
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 24;
  const ctx = c.getContext('2d');
  ctx.drawImage(videoEl, 0, 0, 32, 24);
  const data = ctx.getImageData(0, 0, 32, 24).data;
  const lumas = [];
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) {
    const l = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
    lumas.push(l);
    sum += l;
  }
  const mean = sum / lumas.length;
  let variance = 0;
  for (const l of lumas) variance += (l - mean) * (l - mean);
  return { brightness: Number(mean.toFixed(3)), contrast: Number(Math.sqrt(variance / lumas.length).toFixed(3)) };
}

function attachCamStream() {
  if (!camEmo.active || !camEmo.stream) return;
  const vid = camEmo.mode === 'live' ? $('live-cam-video') : $('mood-cam-video');
  if (vid && vid.srcObject !== camEmo.stream) {
    vid.srcObject = camEmo.stream;
    vid.play().catch(() => {});
  }
}

async function startCameraEmotion(mode = 'mood') {
  if (!navigator.mediaDevices?.getUserMedia) {
    toast('Camera access requires localhost, HTTPS, or the SoulMate Android APK');
    return;
  }
  stopCameraEmotion(false);
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    });
    camEmo.active = true;
    camEmo.mode = mode;
    camEmo.stream = stream;

    if (mode === 'live') {
      $('live-call-overlay')?.classList.add('has-screen');
      const pip = $('live-cam-pip');
      if (pip) pip.style.display = 'block';
      $('live-btn-cam')?.classList.add('active');
      attachCamStream();
      toast('Live Camera Emotion ON — SoulMate can see how you feel');
      setTimeout(() => scanCameraEmotionNow(), 900);
      camEmo.pollId = setInterval(() => {
        if (camEmo.active && camEmo.mode === 'live' && liveCall.open && !liveCall.busy && liveCall.phase !== 'speaking') {
          scanCameraEmotionNow();
        }
      }, 12000);
    } else {
      render();
      setTimeout(() => {
        attachCamStream();
        setTimeout(() => scanCameraEmotionNow(), 800);
      }, 100);
      camEmo.pollId = setInterval(() => {
        if (camEmo.active && camEmo.mode === 'mood' && state.view === 'mood') {
          scanCameraEmotionNow(false);
        }
      }, 10000);
    }
  } catch (err) {
    toast(err?.name === 'NotAllowedError'
      ? 'Camera permission denied — allow Camera access to catch live emotion'
      : 'Could not open front camera on this device');
  }
}

function stopCameraEmotion(shouldRender = true) {
  clearInterval(camEmo.pollId);
  camEmo.pollId = null;
  const prevMode = camEmo.mode;
  if (camEmo.stream) {
    camEmo.stream.getTracks().forEach((t) => t.stop());
    camEmo.stream = null;
  }
  camEmo.active = false;
  camEmo.mode = null;

  if (prevMode === 'live') {
    const pip = $('live-cam-pip');
    if (pip) pip.style.display = 'none';
    const vid = $('live-cam-video');
    if (vid) vid.srcObject = null;
    $('live-btn-cam')?.classList.remove('active');
    if (!screenShare.active) $('live-call-overlay')?.classList.remove('has-screen');
  } else if (shouldRender && state.view === 'mood') {
    render();
  }
}

async function toggleLiveCameraEmotion() {
  if (camEmo.active && camEmo.mode === 'live') {
    stopCameraEmotion(false);
    toast('Live Camera Emotion turned off');
  } else {
    await startCameraEmotion('live');
  }
}

async function scanCameraEmotionNow(shouldRefreshMood = true, emotionHint = null) {
  if (!camEmo.active || camEmo.busy) return;
  camEmo.busy = true;
  try {
    const vid = camEmo.mode === 'live' ? $('live-cam-video') : $('mood-cam-video');
    const imageBase64 = captureScreenFrame(vid, 480);
    const { brightness, contrast } = sampleVideoVisualMetrics(vid);
    const res = await api('/chat/camera-emotion', {
      method: 'POST',
      body: { imageBase64, mimeType: 'image/jpeg', brightness, contrast, emotionHint, logMood: true },
    });
    camEmo.last = res;
    const iconEmo = EMO_ICONS[res.emotion] || '🙂';
    const badgeText = `${iconEmo} ${res.label} (${res.score}/5)`;

    if (camEmo.mode === 'live') {
      const pill = $('live-cam-pill');
      if (pill) pill.textContent = badgeText;
      if (liveCall.open && !liveCall.busy && liveCall.phase !== 'speaking') {
        appendLiveCaption('SoulMate', `[Live Emotion: ${res.label}] ${res.reply}`);
        setLivePhase('speaking', `Detected ${badgeText}`);
        speakText(res.spokenText || res.reply, res.lang || state.user?.lang, () => {
          if (liveCall.open && !liveCall.muted && !liveCall.busy) startLiveListening();
        });
      }
    } else {
      const pill = $('mood-cam-pill');
      if (pill) pill.textContent = badgeText;
      const replyEl = $('mood-cam-reply');
      if (replyEl) replyEl.textContent = res.reply;
      if (shouldRefreshMood && state.view === 'mood') {
        toast(`Caught live emotion: ${res.label} (${res.score}/5)`);
      }
    }
  } catch (err) {
    toast(err.message);
  } finally {
    camEmo.busy = false;
  }
}

function afterMood() {
  if (camEmo.active && camEmo.mode === 'mood') attachCamStream();
}

/* ---------------- mood ---------------- */

async function viewMood() {
  const tz = new Date().getTimezoneOffset();
  const mood = await api(`/mood?days=14&tzOffset=${tz}`);
  const avg = mood.stats.avg;
  const score = avg ? Math.round(Math.min(96, avg * 20)) : null;
  const entries = (mood.entries || []).slice(0, 10);
  const camOn = camEmo.active && camEmo.mode === 'mood';
  const lastCam = camEmo.last;

  return `
    <div class="pagehead">
      <div><h1>Mood</h1><div class="sub">Your patterns, tracked from chat, check-ins, and live camera</div></div>
    </div>
    <div class="grid">
      <section class="card" style="margin-bottom:14px">
        <div class="ch">
          <span class="ico">${icon('camera', 14)}</span>
          <span>Live Camera Emotion Catcher</span>
          <span class="badge" style="margin-left:0">Powered by Google</span>
          <span class="spacer"></span>
          ${camOn
            ? `<button class="btn sm primary" onclick="scanCameraEmotionNow(true)">✨ Scan Now</button>
               <button class="btn sm danger" onclick="stopCameraEmotion(true)">⏹ Stop Camera</button>`
            : `<button class="btn sm primary" onclick="startCameraEmotion('mood')">${icon('camera', 14)} Allow Camera & Catch Emotion</button>`}
        </div>
        ${camOn ? `
          <div class="cam-wrap">
            <div class="cam-box">
              <video id="mood-cam-video" autoplay muted playsinline></video>
              <span class="cam-pill" id="mood-cam-pill">${lastCam ? `${EMO_ICONS[lastCam.emotion] || '🙂'} ${esc(lastCam.label)} (${lastCam.score}/5)` : 'Scanning live face…'}</span>
            </div>
            <div style="flex:1 1 240px">
              <div class="sm-react-box" style="margin-bottom:10px">
                <div class="sm-av"></div>
                <div class="sm-txt" id="mood-cam-reply">${esc(lastCam?.reply || 'Looking at your expression right now…')}</div>
              </div>
              <div class="muted" style="margin-bottom:6px">Not quite right? Tap your true feeling to calibrate:</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px">
                ${[['happy','😊 Happy'],['calm','😌 Calm'],['tired','😴 Tired'],['stressed','😟 Stressed'],['sad','😔 Low']].map(([k, lbl]) =>
                  `<button class="slot" onclick="scanCameraEmotionNow(true,'${k}')">${lbl}</button>`).join('')}
              </div>
            </div>
          </div>`
          : `<p class="muted">Turn on your front camera so SoulMate can catch your live facial expression and automatically log how you are feeling. Your camera stays private and turns off the moment you leave this page or tap Stop.</p>`}
      </section>

      <div class="row">
        <section class="card c26">
          <div class="ch"><span class="ico">${icon('care', 14)}</span><span>Wellness score</span></div>
          <div class="gauge">${gaugeSVG(score ?? 0, 180)}
            <div class="val" style="margin-top:-52px">${score != null ? `${score}<small>%</small>` : '—'}</div>
            <div class="tag">${score == null ? 'No check-ins yet' : score >= 70 ? 'High' : score >= 45 ? 'Moderate' : 'Needs care'}</div>
          </div>
          <div class="muted" style="text-align:center;margin-top:12px">
            ${mood.stats.count} check-ins total · trend: ${esc(mood.stats.trend)}
          </div>
        </section>

        <section class="card c48">
          <div class="ch"><span class="ico">${icon('mood', 14)}</span><span>Mood over two weeks</span></div>
          <div class="chart">${areaChart(mood.series, '#4ADE80', 5, mood.entries || [])}</div>
        </section>

        <section class="card c24">
          <div class="ch"><span class="ico">${icon('chat', 14)}</span><span>Check in</span></div>
          <input class="input" id="mood-note" placeholder="Optional note (e.g. slept well, stressed)…" style="margin-bottom:10px;font-size:13px;padding:9px 12px">
          <div class="face-row" style="margin-bottom:14px">${faceRow('quickMood', mood.stats.latestScore)}</div>
          ${entries.length ? entries.map((e) => `
            <div class="list-row">
              <div>
                <div style="font-size:12.5px">${fmtDate(e.at)} · ${fmtTime(e.at)} ${e.source === 'chat' ? '<span class="badge">Chat</span>' : e.source === 'call' ? '<span class="badge">Live Call</span>' : e.source === 'camera' ? '<span class="badge">Camera</span>' : ''}</div>
                ${e.note ? `<div class="muted">${esc(e.note)}</div>` : ''}
              </div>
              <span>${MOOD_LABELS[e.score] || ''} (${e.score}/5)</span>
            </div>`).join('')
            : '<div class="empty">No check-ins yet.</div>'}
        </section>
      </div>
    </div>`;
}

/* ---------------- care ---------------- */

let careFilters = { lang: '', maxFee: '', spec: '' };

function doctorCard(p, why = null) {
  const initials = p.name.replace(/^Dr\.?\s*/, '').split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join('');
  return `<div class="doc" onclick="openDoctor('${p.id}')">
    <div class="av">${esc(initials)}</div>
    <div style="flex:1;min-width:0">
      <div class="nm">${esc(p.name)}<span class="badge">✓ Verified</span></div>
      <div class="meta">${esc(p.specs.join(' · '))}</div>
      <div class="meta">${esc(p.langs.join(', '))} · ₹${p.fee} · ★ ${p.rating || '—'}</div>
      ${p.nextSlot ? `<div class="meta">Next: ${fmtDate(p.nextSlot)} ${fmtTime(p.nextSlot)}</div>` : ''}
      ${why && why.length ? `<div class="meta" style="color:var(--teal)">Match: ${esc(why.join(', '))}</div>` : ''}
    </div>
  </div>`;
}

async function viewCare() {
  const q = new URLSearchParams();
  if (careFilters.lang) q.set('lang', careFilters.lang);
  if (careFilters.maxFee) q.set('maxFee', careFilters.maxFee);
  if (careFilters.spec) q.set('spec', careFilters.spec);
  const { psychiatrists, facets } = await api('/psychiatrists?' + q.toString());

  const langs = facets?.langs || [...new Set(psychiatrists.flatMap((p) => p.langs))].sort();
  const specs = facets?.specs || [...new Set(psychiatrists.flatMap((p) => p.specs))].sort();
  const hasFilter = Boolean(careFilters.lang || careFilters.maxFee || careFilters.spec);

  return `
    <div class="pagehead">
      <div><h1>Care</h1><div class="sub">Every profile here has had a real registration checked by a human</div></div>
      ${hasFilter ? '<div class="actions"><button class="act" onclick="clearCareFilters()">Reset filters</button></div>' : ''}
    </div>

    <section class="card" style="margin-bottom:14px">
      <div class="ch"><span class="ico">${icon('chat', 14)}</span><span>Quick match for me</span></div>
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        <input class="input" id="match-concern" value="${esc(state.matchQuery.concern)}" placeholder="What is on your mind? (e.g. Anxiety, Sleep, Burnout)" style="flex:2 1 240px">
        <input class="input" id="match-budget" type="number" value="${esc(state.matchQuery.budget)}" placeholder="Max fee ₹ (optional)" style="flex:1 1 140px">
        <button class="btn primary" onclick="runCareMatch()">Find best match</button>
      </div>
      ${state.matchResults ? `<div style="margin-top:12px">
        ${state.matchResults.map((m) => doctorCard({ ...m.psychiatrist, nextSlot: m.nextSlot }, m.why)).join('')}
      </div>` : ''}
    </section>

    <section class="card" style="margin-bottom:14px">
      <div class="ch"><span class="ico">${icon('care', 14)}</span><span>Filter</span></div>
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        <button class="slot${!careFilters.lang ? ' on' : ''}" onclick="setCare('lang','')">Any language</button>
        ${langs.map((l) => `<button class="slot${careFilters.lang === l ? ' on' : ''}" onclick="setCare('lang','${esc(l)}')">${esc(l)}</button>`).join('')}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">
        <button class="slot${!careFilters.maxFee ? ' on' : ''}" onclick="setCare('maxFee','')">Any fee</button>
        ${[600, 700, 800, 900].map((f) => `<button class="slot${String(careFilters.maxFee) === String(f) ? ' on' : ''}" onclick="setCare('maxFee','${f}')">Up to ₹${f}</button>`).join('')}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">
        <button class="slot${!careFilters.spec ? ' on' : ''}" onclick="setCare('spec','')">Any focus</button>
        ${specs.slice(0, 10).map((s) => `<button class="slot${careFilters.spec === s ? ' on' : ''}" onclick="setCare('spec','${esc(s)}')">${esc(s)}</button>`).join('')}
      </div>
    </section>

    ${psychiatrists.length ? psychiatrists.map((p) => doctorCard(p)).join('')
      : '<div class="empty">No one matches those filters. <button class="link" onclick="clearCareFilters()">Reset filters</button></div>'}
  `;
}

async function runCareMatch() {
  const concern = $('match-concern')?.value.trim() || '';
  const budget = $('match-budget')?.value.trim() || '';
  state.matchQuery = { concern, budget };
  try {
    const { matches } = await api('/psychiatrists/match', {
      method: 'POST',
      body: { concern, budget: budget ? Number(budget) : 0 },
    });
    state.matchResults = matches;
    render();
  } catch (err) { toast(err.message); }
}

function clearCareFilters() {
  careFilters = { lang: '', maxFee: '', spec: '' };
  render();
}

function setCare(key, value) {
  careFilters[key] = value;
  render();
}

async function openDoctor(id) {
  state.selectedDoctor = id;
  state.selectedSlot = null;
  go('doctor');
}

async function viewDoctor() {
  if (!state.selectedDoctor) { go('care'); return ''; }
  const { psychiatrist: p, slots } = await api(`/psychiatrists/${state.selectedDoctor}`);
  state.selectedSlotObj = slots.find((s) => s.id === state.selectedSlot) || null;
  return `
    <div class="pagehead">
      <div><h1>${esc(p.name)}</h1><div class="sub">${esc(p.degree)}</div></div>
      <div class="actions"><button class="act" onclick="go('care')">Back</button></div>
    </div>

    <div class="grid">
      <div class="row">
        <section class="card c48">
          <div class="ch"><span class="ico">${icon('care', 14)}</span><span>About</span></div>
          <p class="p">${esc(p.about)}</p>
          <div class="list-row"><span class="muted">Experience</span><span>${p.exp} years</span></div>
          <div class="list-row"><span class="muted">Languages</span><span>${esc(p.langs.join(', '))}</span></div>
          <div class="list-row"><span class="muted">Session</span><span>${esc(p.mode)}</span></div>
          <div class="list-row"><span class="muted">Clinic</span><span>${esc(p.clinic)}</span></div>
          <div class="list-row"><span class="muted">Fee</span><span>₹${p.fee}</span></div>
        </section>

        <section class="card c48">
          <div class="ch"><span class="ico">${icon('mood', 14)}</span><span>Pick a slot</span></div>
          ${slots.length ? `<div class="slots">${slots.map((s) =>
            `<button class="slot${state.selectedSlot === s.id ? ' on' : ''}" onclick="pickSlot('${s.id}')">${fmtDate(s.at)} · ${fmtTime(s.at)}</button>`).join('')}</div>`
            : '<div class="empty">No open slots this week.</div>'}
          <button class="btn primary wide" style="margin-top:16px" ${state.selectedSlot ? '' : 'disabled'} onclick="go('booking')">Continue</button>
        </section>
      </div>
    </div>`;
}

function pickSlot(id) {
  state.selectedSlot = id;
  render();
}

async function viewBooking() {
  if (!state.selectedDoctor || !state.selectedSlot) { go('care'); return ''; }
  const { psychiatrist: p, slots } = await api(`/psychiatrists/${state.selectedDoctor}`);
  const slot = slots.find((s) => s.id === state.selectedSlot);
  const modes = String(p.mode || 'Video').split('/').map((m) => m.trim()).filter(Boolean);
  if (!modes.includes(state.selectedMode)) state.selectedMode = modes[0] || 'Video';

  return `
    <div class="pagehead">
      <div><h1>Confirm</h1><div class="sub">${esc(p.name)}</div></div>
      <div class="actions"><button class="act" onclick="go('doctor')">Back</button></div>
    </div>
    <div class="grid"><div class="row">
      <section class="card c48">
        <div class="ch"><span class="ico">${icon('care', 14)}</span><span>Session</span></div>
        <div class="list-row"><span class="muted">Time</span><span>${slot ? `${fmtDate(slot.at)} · ${fmtTime(slot.at)}` : 'Selected slot'}</span></div>
        <div class="list-row"><span class="muted">Fee</span><span>₹${p.fee}</span></div>
        <div class="field" style="margin-top:12px">
          <label>Session mode</label>
          <div class="slots">
            ${modes.map((m) => `<button class="slot${state.selectedMode === m ? ' on' : ''}" onclick="pickMode('${esc(m)}')">${esc(m)}</button>`).join('')}
          </div>
        </div>
        <div class="note" style="margin-top:14px">
          Demo payment — no real money is charged.
        </div>
      </section>

      <section class="card c48">
        <div class="ch"><span class="ico">${icon('profile', 14)}</span><span>Share your summary</span></div>
        <p class="p">A one-page summary of what we have talked about, so you do not start from scratch. Shared with this doctor only, for this session only.</p>
        <button class="btn ${state.bookingConsent ? 'primary' : ''} wide" style="margin-top:12px" onclick="toggleConsent()">
          ${state.bookingConsent ? '✓ Consent given — summary will be shared' : 'Consent off — tap to share summary'}
        </button>
        <button class="btn primary wide" style="margin-top:10px" onclick="book()">Pay ₹${p.fee} and book</button>
      </section>
    </div></div>`;
}

function pickMode(mode) {
  state.selectedMode = mode;
  render();
}

function toggleConsent() {
  state.bookingConsent = !state.bookingConsent;
  render();
}

async function book() {
  try {
    const { appointment } = await api('/appointments', {
      method: 'POST',
      body: {
        psychiatristId: state.selectedDoctor,
        slotId: state.selectedSlot,
        mode: state.selectedMode || 'Video',
        consent: state.bookingConsent,
      },
    });
    toast('Booked for ' + fmtDate(appointment.at));
    state.selectedSlot = null;
    state.bookingConsent = false;
    go('profile');
  } catch (err) { toast(err.message); }
}

/* ---------------- profile ---------------- */

async function viewProfile() {
  const [{ appointments }, { notifications }, { timeline }] = await Promise.all([
    api('/appointments'),
    api('/notifications'),
    api('/timeline'),
  ]);
  const u = state.user;
  return `
    <div class="pagehead"><div><h1>${esc(u.name)}</h1>
      <div class="sub">${u.plan === 'plus' ? 'SoulMate+' : 'Free plan'} · ${LANGUAGES[u.lang] || 'English'} · ${u.role}</div></div></div>

    <div class="grid">
      <div class="row">
        <section class="card c48">
          <div class="ch"><span class="ico">${icon('care', 14)}</span><span>Sessions</span></div>
          ${appointments.length ? appointments.map((a) => `
            <div class="list-row" style="flex-direction:column;align-items:stretch;gap:8px">
              <div style="display:flex;align-items:center;justify-content:space-between">
                <div><div>${esc(a.psychiatristName)}</div><div class="muted">${fmtDate(a.at)} ${fmtTime(a.at)} · ${esc(a.mode)} · ₹${a.fee}</div></div>
                <span class="badge">${esc(a.status)}</span>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:6px">
                <button class="btn sm" onclick="viewReport('${a.id}')">View summary</button>
                <button class="btn sm" onclick="setApptConsent('${a.id}', ${!a.consent})">${a.consent ? 'Withdraw consent' : 'Share summary'}</button>
              </div>
            </div>`).join('') : '<div class="empty">No sessions booked yet.</div>'}
        </section>

        <section class="card c48">
          <div class="ch"><span class="ico">${icon('profile', 14)}</span><span>Account</span></div>
          <div class="list-row" onclick="go('settings')" style="cursor:pointer"><span>Settings</span><span>›</span></div>
          ${u.role === 'psychiatrist' ? '<div class="list-row" onclick="go(\'portal\')" style="cursor:pointer"><span>Psychiatrist portal</span><span>›</span></div>' : ''}
          ${u.role === 'admin' ? '<div class="list-row" onclick="go(\'admin\')" style="cursor:pointer"><span>Admin console</span><span>›</span></div>' : ''}
          <button class="btn wide" style="margin-top:14px" onclick="logout()">Log out</button>
        </section>
      </div>

      <div class="row">
        <section class="card c48">
          <div class="ch"><span class="ico">${icon('chat', 14)}</span><span>Notifications</span></div>
          ${notifications.length ? notifications.slice(0, 6).map((n) => `
            <div class="list-row">
              <span>${esc(n.text)}</span>
              <span class="muted">${fmtDate(n.at)}</span>
            </div>`).join('') : '<div class="empty">No notifications yet.</div>'}
        </section>

        <section class="card c48">
          <div class="ch"><span class="ico">${icon('mood', 14)}</span><span>Journey</span></div>
          ${timeline.length ? timeline.slice(0, 6).map((t) => `
            <div class="list-row">
              <div><div>${esc(t.title)}</div><div class="muted">${esc(t.description)}</div></div>
              <span class="muted">${fmtDate(t.at)}</span>
            </div>`).join('') : '<div class="empty">No events yet.</div>'}
        </section>
      </div>
    </div>`;
}

async function setApptConsent(id, consent) {
  try {
    await api(`/appointments/${id}/consent`, { method: 'POST', body: { consent } });
    toast(consent ? 'Summary shared with doctor' : 'Summary hidden from doctor');
    render();
  } catch (err) { toast(err.message); }
}

async function viewReport(appointmentId) {
  try {
    const { report } = await api(`/reports/${appointmentId}`);
    const c = report.content;
    showModal('Pre-session Summary', `
      <p class="p" style="margin-bottom:12px">${esc(c.summary)}</p>
      <div class="list-row"><span class="muted">Average mood</span><span>${c.avgMood != null ? c.avgMood + '/5' : '—'}</span></div>
      <div class="list-row"><span class="muted">Messages exchanged</span><span>${c.messages}</span></div>
      <div class="list-row"><span class="muted">Sleep mentions</span><span>${c.sleepMentions}</span></div>
      <div class="list-row"><span class="muted">Social mentions</span><span>${c.socialMentions}</span></div>
      <div class="list-row"><span class="muted">Risk alerts</span><span>${c.riskEvents}</span></div>
      ${c.memories && c.memories.length ? `
        <div style="margin-top:14px">
          <div class="muted" style="margin-bottom:6px">Key things shared</div>
          ${c.memories.map((m) => `<div class="note good" style="margin-top:6px">“${esc(m)}”</div>`).join('')}
        </div>` : ''}
    `);
  } catch (err) { toast(err.message); }
}

/* ---------------- settings ---------------- */

async function viewSettings() {
  const { memories } = await api('/memory');
  return `
    <div class="pagehead"><div><h1>Settings</h1><div class="sub">Profile, language, memory and privacy</div></div></div>
    <div class="grid"><div class="row">
      <section class="card c48">
        <div class="ch"><span class="ico">${icon('profile', 14)}</span><span>Preferences</span></div>
        <div class="field"><label>Your name</label>
          <div style="display:flex;gap:8px">
            <input class="input" id="set-name" value="${esc(state.user.name)}">
            <button class="btn sm" onclick="saveName()">Save</button>
          </div></div>
        <div class="field"><label>How should I address you?</label>
          <select class="input" onchange="updateMe({gender:this.value})">
            <option value="skip" ${state.user.gender === 'skip' ? 'selected' : ''}>Prefer not to say</option>
            <option value="female" ${state.user.gender === 'female' ? 'selected' : ''}>Female</option>
            <option value="male" ${state.user.gender === 'male' ? 'selected' : ''}>Male</option>
            <option value="other" ${state.user.gender === 'other' ? 'selected' : ''}>Other</option>
          </select></div>
        <div class="field"><label>Language</label>
          <select class="input" onchange="updateMe({lang:this.value})">
            ${Object.entries(LANGUAGES).map(([k, v]) => `<option value="${k}" ${state.user.lang === k ? 'selected' : ''}>${v}</option>`).join('')}
          </select></div>
        <div class="field"><label>Companion mode</label>
          <select class="input" onchange="updateMe({mode:this.value})">
            ${['friend', 'coach', 'mentor', 'wellness', 'motivator'].map((m) => `<option value="${m}" ${state.user.mode === m ? 'selected' : ''}>${m}</option>`).join('')}
          </select></div>
        <div class="field"><label>SoulMate Voice (Comfort Zone)</label>
          <div style="display:flex;gap:8px;align-items:center">
            <select class="input" id="set-voice-gender" style="flex:1" onchange="setVoiceGender(this.value, { preview: true })">
              <option value="female" ${getVoiceGender() === 'female' ? 'selected' : ''}>👩 Female Voice</option>
              <option value="male" ${getVoiceGender() === 'male' ? 'selected' : ''}>👨 Male Voice</option>
            </select>
            <button class="btn sm" onclick="setVoiceGender(getVoiceGender(), { preview: true })">Preview</button>
          </div></div>
        <div class="field"><label>Server connection</label>
          <div style="display:flex;gap:8px;align-items:center">
            <span class="muted" style="flex:1;overflow:hidden;text-overflow:ellipsis">${esc(getServerOrigin() || location.origin)}</span>
            <button class="btn sm" onclick="configureServerUrl()">Change</button>
          </div></div>
      </section>

      <section class="card c48">
        <div class="ch"><span class="ico">${icon('chat', 14)}</span><span>What I remember (${memories.length})</span></div>
        ${memories.length ? [...memories].reverse().map((m) => `
          <div class="list-row">
            <span style="flex:1;padding-right:10px">${esc(m.text.slice(0, 90))}</span>
            <button class="btn sm" onclick="forgetOne('${m.id}')">Forget</button>
          </div>`).join('') : '<div class="empty">Nothing stored yet.</div>'}
        <button class="btn danger wide" style="margin-top:12px" onclick="forgetAll()">Forget everything</button>
        <button class="btn danger wide" style="margin-top:8px" onclick="deleteAccount()">Delete my account</button>
      </section>
    </div></div>`;
}

async function saveName() {
  const name = $('set-name')?.value.trim();
  if (!name || name.length < 2) { toast('Enter at least 2 characters'); return; }
  await updateMe({ name });
}

async function updateMe(patch) {
  try {
    const { user } = await api('/auth/me', { method: 'PATCH', body: patch });
    state.user = user;
    toast('Saved');
    render();
  } catch (err) { toast(err.message); }
}

async function forgetOne(id) {
  try {
    await api('/memory/' + id, { method: 'DELETE' });
    toast('Forgotten');
    render();
  } catch (err) { toast(err.message); }
}

async function forgetAll() {
  try {
    await api('/memory', { method: 'DELETE' });
    toast('I have forgotten everything from before.');
    render();
  } catch (err) { toast(err.message); }
}

async function deleteAccount() {
  if (!confirm('Delete your account and everything in it? This cannot be undone.')) return;
  try {
    await api('/auth/me', { method: 'DELETE' });
    logout();
  } catch (err) { toast(err.message); }
}

/* ---------------- psychiatrist portal ---------------- */

let portalProfileCache = null;

async function viewPortal() {
  const { psychiatrist: p, appointments, stats } = await api('/portal/summary');
  portalProfileCache = p;
  const status = p?.status || 'verified';

  let statusBanner = '';
  if (p && status === 'pending') {
    statusBanner = `
      <div class="note" style="margin-bottom:14px">
        <b>⏳ Verification Under Review</b> — Your registration (<b>${esc(p.reg)}</b> · ${esc(p.degree)}) and uploaded certificate photos are being reviewed by an Admin. Once approved, your profile will automatically appear in the Care marketplace and you can accept bookings.
        <div class="doc-thumb-row">
          ${(p.documents || []).map((d, i) => `<button class="doc-thumb" onclick="viewPortalDoc(${i})">📄 ${esc(d.type)}</button>`).join('')}
        </div>
      </div>`;
  } else if (p && status === 'rejected') {
    statusBanner = `
      <div class="note danger" style="margin-bottom:14px">
        <b>❌ Verification Rejected</b> — ${esc(p.rejectionReason || 'Documents could not be verified.')}
        <div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center">
          <input type="file" id="resub-cert" accept="image/*" style="font-size:12px">
          <button class="btn sm primary" onclick="resubmitPsyCert()">Re-upload Certificate & Resubmit</button>
        </div>
      </div>`;
  } else if (p && status === 'verified') {
    statusBanner = `
      <div class="note good" style="margin-bottom:14px">
        <b>✓ Verified Psychiatrist</b> — Live in the Care marketplace (${esc(p.degree)} · ${esc(p.reg)} · ₹${p.fee}/session)
      </div>`;
  }

  return `
    <div class="pagehead"><div><h1>Psychiatrist Portal</h1><div class="sub">Verification status, sessions and earnings</div></div></div>
    ${statusBanner}
    <div class="grid">
      <div class="row">
        <section class="card c24"><div class="ch"><span class="ico">${icon('care', 14)}</span><span>Today</span></div>
          <div style="font-size:28px;font-weight:600">${stats.today}</div></section>
        <section class="card c24"><div class="ch"><span class="ico">${icon('chat', 14)}</span><span>All sessions</span></div>
          <div style="font-size:28px;font-weight:600">${stats.total}</div></section>
        <section class="card c24"><div class="ch"><span class="ico">${icon('mood', 14)}</span><span>Net earnings</span></div>
          <div style="font-size:28px;font-weight:600">₹${stats.net}</div></section>
        <section class="card c24"><div class="ch"><span class="ico">${icon('profile', 14)}</span><span>Open slots</span></div>
          <div style="font-size:28px;font-weight:600">${stats.openSlots}</div></section>
      </div>
      <div class="row">
        <section class="card c48">
          <div class="ch"><span class="ico">${icon('care', 14)}</span><span>Appointments</span></div>
          ${appointments.length ? appointments.map((a) => `
            <div class="list-row">
              <div>
                <div>${esc(a.patientName || 'Patient')} · ${fmtDate(a.at)} ${fmtTime(a.at)}</div>
                <div class="muted">${esc(a.mode)} · ₹${a.fee}</div>
              </div>
              <div style="display:flex;align-items:center;gap:6px">
                ${a.consent
                  ? `<button class="btn sm" onclick="viewReport('${a.id}')">View summary</button>`
                  : '<span class="badge">No consent</span>'}
              </div>
            </div>`).join('') : '<div class="empty">No appointments yet.</div>'}
        </section>
        <section class="card c48">
          <div class="ch"><span class="ico">${icon('mood', 14)}</span><span>Availability</span></div>
          <p class="p">${status === 'verified' ? 'Add more open slots to your calendar.' : 'Slots will unlock automatically once an Admin verifies your certificate.'}</p>
          <button class="btn primary wide" style="margin-top:12px" ${status === 'verified' ? '' : 'disabled'} onclick="addSlots()">Add slots</button>
        </section>
      </div>
    </div>`;
}

function viewPortalDoc(idx) {
  const doc = portalProfileCache?.documents?.[idx];
  if (!doc) return;
  showModal(doc.type, doc.dataUrl
    ? `<img src="${doc.dataUrl}" alt="${esc(doc.file)}" style="width:100%;border-radius:12px;border:1px solid var(--line-strong)"><div class="muted" style="margin-top:8px">${esc(doc.file)}</div>`
    : `<p class="p">Document file: ${esc(doc.file)}</p>`);
}

async function resubmitPsyCert() {
  const file = $('resub-cert')?.files?.[0];
  if (!file) { toast('Pick a new certificate photo first'); return; }
  try {
    const doc = await compressImageFile(file);
    const docs = (portalProfileCache?.documents || []).filter((d) => !/certificate|degree/i.test(d.type));
    docs.unshift({ type: 'Medical Degree / Registration Certificate', file: doc.file, dataUrl: doc.dataUrl });
    await api('/portal/resubmit', { method: 'POST', body: { documents: docs } });
    toast('Re-submitted for Admin verification!');
    render();
  } catch (err) { toast(err.message); }
}

async function addSlots() {
  try {
    const { created } = await api('/portal/availability', { method: 'POST' });
    toast(created + ' slots added');
    render();
  } catch (err) { toast(err.message); }
}

/* ---------------- psychiatrist: shared patient details & language ---------------- */

async function viewSharedPatients() {
  const { shared, lockedCount } = await api('/portal/shared');
  return `
    <div class="pagehead">
      <div>
        <h1>Patient Shared Details</h1>
        <div class="sub">Only shown when a patient explicitly feels comfortable and grants consent</div>
      </div>
      <div class="actions">
        <button class="act" onclick="go('portal')">Back to Portal</button>
      </div>
    </div>

    ${lockedCount > 0 ? `<div class="note" style="margin-bottom:14px">🔒 <b>${lockedCount}</b> booked patient${lockedCount > 1 ? 's have' : ' has'} not consented to sharing chat details — their privacy is strictly protected.</div>` : ''}

    ${shared.length ? shared.map((s) => `
      <section class="card" style="margin-bottom:14px">
        <div class="ch">
          <span class="ico">${icon('profile', 14)}</span>
          <span style="font-weight:600;color:var(--ink)">${esc(s.patientName)}</span>
          <span class="badge">✓ Consent given</span>
          <span class="spacer"></span>
          <span class="muted">${fmtDate(s.scheduledAt)} · ${fmtTime(s.scheduledAt)} · ${esc(s.mode)}</span>
        </div>

        <p class="p" style="margin-bottom:10px">${esc(s.summary?.summary || '')}</p>
        <div class="stats" style="margin-bottom:12px">
          <div class="stat"><span class="si">${icon('mood', 13)}</span><div><div class="k">Avg Mood</div><div class="v">${s.summary?.avgMood != null ? s.summary.avgMood + '/5' : '—'}</div></div></div>
          <div class="stat"><span class="si">${icon('chat', 13)}</span><div><div class="k">Messages</div><div class="v">${s.summary?.messages ?? 0}</div></div></div>
          <div class="stat"><span class="si">${icon('mood', 13)}</span><div><div class="k">Sleep Notes</div><div class="v">${s.summary?.sleepMentions ?? 0}</div></div></div>
          <div class="stat"><span class="si">${icon('care', 13)}</span><div><div class="k">Risk Alerts</div><div class="v">${s.summary?.riskEvents ?? 0}</div></div></div>
        </div>

        ${s.summary?.memories?.length ? `
          <div style="margin-bottom:10px">
            <div class="muted" style="margin-bottom:6px">Key highlights shared by patient</div>
            ${s.summary.memories.map((m) => `<div class="note good" style="margin-top:6px">“${esc(m)}”</div>`).join('')}
          </div>` : ''}

        ${s.recentChat?.length ? `
          <div style="margin-top:10px">
            <div class="muted" style="margin-bottom:6px">Recent shared chat context</div>
            ${s.recentChat.map((c) => `
              <div class="list-row">
                <span style="flex:1;padding-right:10px">${esc(c.content)}</span>
                <span class="badge">${esc(c.emotion)}</span>
              </div>`).join('')}
          </div>` : ''}

        <div style="margin-top:12px">
          <button class="btn sm primary" onclick="viewReport('${s.appointmentId}')">Open Full Summary Report</button>
        </div>
      </section>
    `).join('') : `
      <section class="card">
        <div class="empty">
          No patients have shared their chat details yet.<br>
          <span class="muted">When a patient books a session and enables consent, their shared summary and highlights will appear here automatically.</span>
        </div>
      </section>
    `}
  `;
}

function openPsyLanguageModal() {
  const current = state.user?.lang || 'en';
  showModal('Choose Language', `
    <p class="muted" style="margin-bottom:12px">Select your preferred language for Talk, Live Call, and SoulMate tools.</p>
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">
      ${Object.entries(LANGUAGES).map(([code, label]) => `
        <button class="slot${current === code ? ' on' : ''}" onclick="setPsyLang('${code}')" style="text-align:left;padding:11px 14px">
          ${esc(label)} ${current === code ? '✓' : ''}
        </button>`).join('')}
    </div>
  `);
}

async function setPsyLang(lang) {
  await switchChatLang(lang);
  closeModal();
  render();
}

/* ---------------- admin ---------------- */

let adminPendingMap = {};

async function viewAdmin() {
  const [stats, pending, risks, usersRes] = await Promise.all([
    api('/admin/stats'), api('/admin/verifications'), api('/admin/risk-events'), api('/admin/users'),
  ]);
  adminPendingMap = {};
  pending.pending.forEach((p) => { adminPendingMap[p.id] = p; });

  return `
    <div class="pagehead"><div><h1>Admin</h1><div class="sub">Psychiatrist certificate verification, users and safety</div></div></div>
    <div class="grid">
      <div class="row">
        <section class="card c24"><div class="ch"><span class="ico">${icon('profile', 14)}</span><span>Users</span></div><div style="font-size:26px;font-weight:600">${stats.users}</div></section>
        <section class="card c24"><div class="ch"><span class="ico">${icon('care', 14)}</span><span>Verified</span></div><div style="font-size:26px;font-weight:600">${stats.verified}</div></section>
        <section class="card c24"><div class="ch"><span class="ico">${icon('mood', 14)}</span><span>Pending</span></div><div style="font-size:26px;font-weight:600">${stats.pending}</div></section>
        <section class="card c24"><div class="ch"><span class="ico">${icon('chat', 14)}</span><span>Risk events</span></div><div style="font-size:26px;font-weight:600">${stats.riskEvents}</div></section>
      </div>

      <div class="row">
        <section class="card c48">
          <div class="ch"><span class="ico">${icon('care', 14)}</span><span>Verification queue (${pending.pending.length})</span></div>
          ${pending.pending.length ? pending.pending.map((p) => `
            <div class="list-row" style="flex-direction:column;align-items:stretch;gap:8px">
              <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px">
                <div>
                  <div style="font-weight:600">${esc(p.name)}</div>
                  <div class="muted">${esc(p.degree)} · Reg: <b>${esc(p.reg)}</b></div>
                  <div class="muted">${p.exp || 0} yrs · ₹${p.fee} · ${esc((p.langs || []).join(', '))}${p.phone ? ` · 📞 ${esc(p.phone)}` : ''}</div>
                  ${p.clinic ? `<div class="muted">${esc(p.clinic)}</div>` : ''}
                </div>
                <div style="display:flex;gap:6px;flex:none">
                  <button class="btn sm primary" onclick="decide('${p.id}',true)">Approve</button>
                  <button class="btn sm danger" onclick="decide('${p.id}',false)">Reject</button>
                </div>
              </div>
              <div class="doc-thumb-row">
                ${(p.documents || []).map((d, i) => `<button class="doc-thumb" onclick="viewAdminDoc('${p.id}',${i})">🔍 ${esc(d.type)}</button>`).join('')}
              </div>
            </div>`).join('') : '<div class="empty">Queue is clear.</div>'}
        </section>

        <section class="card c48">
          <div class="ch"><span class="ico">${icon('mood', 14)}</span><span>Risk events</span></div>
          ${risks.events.length ? risks.events.slice(0, 10).map((e) => `
            <div class="list-row" style="align-items:flex-start;gap:8px">
              <div style="flex:1">
                <div>${esc(e.userName)} <span class="muted">· ${esc(e.reason || '')}</span></div>
                <div class="muted">${esc(e.text.slice(0, 70))}</div>
              </div>
              <div style="display:flex;align-items:center;gap:6px">
                <span class="badge" style="background:rgba(251,113,133,.15);color:#FFC7CF;border-color:rgba(251,113,133,.34)">Tier ${e.tier}</span>
                ${e.reviewed ? '<span class="badge">Reviewed</span>' : `<button class="btn sm" onclick="reviewRisk('${e.id}')">Mark reviewed</button>`}
              </div>
            </div>`).join('') : '<div class="empty">No risk events.</div>'}
        </section>
      </div>

      <div class="row">
        <section class="card c48">
          <div class="ch"><span class="ico">${icon('profile', 14)}</span><span>Registered users (${usersRes.users.length})</span></div>
          ${usersRes.users.slice(0, 15).map((u) => `
            <div class="list-row">
              <div><div>${esc(u.name)}</div><div class="muted">${esc(u.phone)} · ${esc(LANGUAGES[u.lang] || u.lang)}</div></div>
              <span class="badge">${esc(u.role)}</span>
            </div>`).join('')}
        </section>
      </div>
    </div>`;
}

function viewAdminDoc(psyId, idx) {
  const p = adminPendingMap[psyId];
  const doc = p?.documents?.[idx];
  if (!doc) return;
  showModal(`${p.name} — ${doc.type}`, doc.dataUrl
    ? `<img src="${doc.dataUrl}" alt="${esc(doc.file)}" style="width:100%;border-radius:12px;border:1px solid var(--line-strong)"><div class="muted" style="margin-top:8px">Reg No: ${esc(p.reg)} · File: ${esc(doc.file)}</div>`
    : `<p class="p">Demo placeholder document: <b>${esc(doc.file)}</b><br>Registration No: ${esc(p.reg)}</p>`);
}

async function reviewRisk(id) {
  try {
    await api(`/admin/risk-events/${id}/review`, { method: 'POST' });
    toast('Marked reviewed');
    render();
  } catch (err) { toast(err.message); }
}

async function decide(id, approve) {
  try {
    const reason = approve ? undefined : (prompt('Rejection reason (optional):') || undefined);
    await api(`/admin/verifications/${id}/decide`, { method: 'POST', body: { approve, reason } });
    toast(approve ? 'Approved' : 'Rejected');
    render();
  } catch (err) { toast(err.message); }
}

/* ---------------- boot ---------------- */

(async function boot() {
  const langSelect = $('reg-lang');
  langSelect.innerHTML = Object.entries(LANGUAGES)
    .map(([k, v]) => `<option value="${k}">${v}</option>`).join('');

  if (!isNativeApp() && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
  await detectNativeServer();

  if (state.token) {
    try {
      const { user } = await api('/auth/me');
      state.user = user;
      go(landingView(user));
      return;
    } catch {
      state.token = null;
      localStorage.removeItem('sm_token');
    }
  }
  showAuth();
})();
