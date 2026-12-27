// App shell: configuration, view switching, refresh loop and the settings sheet.
import { Feed } from './data.js?v=6';
import { VIEWS, summarize } from './views.js?v=6';

const LS_CFG = 'tepemde.cfg.v2';
const LS_SEEN = 'tepemde.seen.v1';
const DEFAULTS = { lat: 47.3769, lon: 8.5417, label: 'Zürih', radiusKm: 40, view: 'poster', cycle: 0, demo: true, refresh: 10 };
// Live data is built in but off for now: sample traffic is the default. Untick "Demo" in the settings
// or open the page with ?demo=0 to use the live sources (see data.js and proxy/).
const $ = (sel, root = document) => root.querySelector(sel);

function loadConfig() {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(LS_CFG) || '{}') || {};
  } catch {
    saved = {};
  }
  const cfg = { ...DEFAULTS, ...saved };
  const q = new URLSearchParams(location.search);
  const num = (k) => (q.has(k) && q.get(k) !== '' && Number.isFinite(Number(q.get(k))) ? Number(q.get(k)) : null);
  if (num('lat') != null && num('lon') != null) {
    cfg.lat = num('lat');
    cfg.lon = num('lon');
    cfg.label = q.get('ad') || 'Buranın';
  }
  if (q.get('ad')) cfg.label = q.get('ad');
  if (num('r') != null) cfg.radiusKm = num('r');
  if (num('dongu') != null) cfg.cycle = num('dongu');
  if (q.get('gorunum')) cfg.view = q.get('gorunum');
  if (q.has('demo')) cfg.demo = q.get('demo') !== '0';
  // Address-bar only, never stored: "cerceve" runs the app as the screen inside another page,
  // "pin" marks the place name as an address.
  cfg.embed = q.has('cerceve') && window.parent !== window;
  cfg.pin = q.has('pin');
  cfg.lat = Math.max(-85, Math.min(85, cfg.lat));
  cfg.lon = Math.max(-180, Math.min(180, cfg.lon));
  cfg.radiusKm = Math.max(5, Math.min(400, cfg.radiusKm));
  cfg.refresh = Math.max(5, Math.min(120, cfg.refresh));
  if (!VIEWS.some((v) => v.id === cfg.view)) cfg.view = 'poster';
  return cfg;
}

const cfg = loadConfig();
const saveConfig = () => {
  if (cfg.embed) return; // a framed screen must not overwrite the standalone app's settings
  try {
    const { embed, pin, ...keep } = cfg;
    localStorage.setItem(LS_CFG, JSON.stringify(keep));
  } catch {
    /* private mode: settings last for this visit only */
  }
};

// ---------- "seen today" log for the spotter card ----------
const today = () => new Date().toLocaleDateString('sv-SE');
let seen = { day: today(), list: [] };
try {
  const s = JSON.parse(localStorage.getItem(LS_SEEN) || 'null');
  if (s && s.day === today() && Array.isArray(s.list)) seen = s;
} catch {
  /* start a fresh log */
}
function noteSeen(a) {
  if (seen.day !== today()) seen = { day: today(), list: [] };
  if (!seen.list.some((e) => e.hex === a.hex)) {
    seen.list.push({ hex: a.hex, t: Date.now() });
    try {
      localStorage.setItem(LS_SEEN, JSON.stringify(seen));
    } catch {
      /* ignore */
    }
  }
}
const ctx = {
  cfg,
  seenIndex: (a) => Math.max(1, seen.list.findIndex((e) => e.hex === a.hex) + 1),
  seenAt: (a) => {
    const e = seen.list.find((x) => x.hex === a.hex);
    return new Date(e ? e.t : Date.now()).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  },
};

// ---------- stage ----------
const stage = $('#stage');
const viewEl = $('#view');
let current = VIEWS.find((v) => v.id === cfg.view) || VIEWS[0];
let state = { mode: 'init', source: '', aircraft: [], airborne: [], primary: null, updated: 0 };

function fit() {
  const s = Math.min(innerWidth / 1280, innerHeight / 800);
  stage.style.transform = `translate(${((innerWidth - 1280 * s) / 2).toFixed(1)}px, ${((innerHeight - 800 * s) / 2).toFixed(1)}px) scale(${s.toFixed(4)})`;
}
addEventListener('resize', fit);
fit();

function chrome() {
  const live = state.mode === 'live';
  for (const dot of viewEl.querySelectorAll('.dot')) dot.className = `dot ${state.mode}`;
  for (const st of viewEl.querySelectorAll('.status')) st.textContent = live ? 'CANLI' : state.mode === 'demo' ? 'DEMO' : 'BAĞLANIYOR';
  for (const c of viewEl.querySelectorAll('.clock')) c.textContent = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

// Tell the embedding page what is on screen so it can label its own controls.
function tell() {
  if (!cfg.embed) return;
  window.parent.postMessage(
    { type: 'tepemde:state', view: current.id, mode: state.mode, source: state.source, count: state.airborne.length, primary: summarize(state.primary) },
    location.origin
  );
}

function paint() {
  if (state.primary) noteSeen(state.primary);
  current.update(viewEl, state, ctx);
  chrome();
  tell();
}

function show(view) {
  current = view;
  cfg.view = view.id;
  saveConfig();
  document.body.dataset.view = view.id;
  viewEl.className = `view v-${view.id}`;
  viewEl.style.animation = 'none';
  void viewEl.offsetWidth; // restart the fade for every switch
  viewEl.style.animation = '';
  viewEl.removeAttribute('data-sky');
  viewEl.innerHTML = view.shell(ctx);
  $('#dots').innerHTML = VIEWS.map((v) => `<button type="button" data-view="${v.id}" class="${v === view ? 'on' : ''}" aria-label="${v.name}"></button>`).join('');
  paint();
}

function step(delta) {
  const i = VIEWS.indexOf(current);
  show(VIEWS[(i + delta + VIEWS.length) % VIEWS.length]);
  armCycle();
}

// ---------- refresh loop ----------
const feed = new Feed(cfg, (snap) => {
  state = snap;
  paint();
});
let busy = false;
async function refresh() {
  if (busy || document.hidden) return; // no polling while the page is in a background tab
  busy = true;
  try {
    state = await feed.tick();
    paint();
  } finally {
    busy = false;
  }
}
let loop = null;
function armLoop() {
  clearInterval(loop);
  loop = setInterval(refresh, cfg.refresh * 1000);
}
let cycleTimer = null;
function armCycle() {
  clearInterval(cycleTimer);
  if (cfg.cycle > 0) cycleTimer = setInterval(() => show(VIEWS[(VIEWS.indexOf(current) + 1) % VIEWS.length]), Math.max(8, cfg.cycle) * 1000);
}
setInterval(chrome, 5000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refresh();
});

// ---------- input ----------
$('#dots').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-view]');
  if (b) {
    show(VIEWS.find((v) => v.id === b.dataset.view));
    armCycle();
  }
});
stage.addEventListener('click', (e) => {
  if (e.target.closest('button, a, input, select, #dots')) return;
  const r = stage.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width;
  if (x < 0.22) step(-1);
  else if (x > 0.78) step(1);
});
let touchX = null;
stage.addEventListener('touchstart', (e) => (touchX = e.touches[0].clientX), { passive: true });
stage.addEventListener('touchend', (e) => {
  if (touchX == null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  touchX = null;
  if (Math.abs(dx) > 60) step(dx < 0 ? 1 : -1);
});
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, select')) return;
  if (e.key === 'ArrowRight') step(1);
  else if (e.key === 'ArrowLeft') step(-1);
  else if (e.key === 's' || e.key === 'S') openSettings();
  else if (e.key === 'Escape') closeSettings();
});

function goTo(id) {
  const v = VIEWS.find((x) => x.id === id);
  if (!v) return false;
  if (v !== current) {
    show(v);
    armCycle();
  } else {
    tell();
  }
  return true;
}
addEventListener('message', (e) => {
  if (e.origin !== location.origin || !e.data || e.data.type !== 'tepemde:view') return;
  goTo(e.data.view);
});
// Same-origin host pages can also call this directly.
window.tepemde = { show: goTo, views: VIEWS.map((v) => v.id) };

// ---------- settings ----------
const sheet = $('#settings');
const form = $('#settings form');
function openSettings() {
  form.label.value = cfg.label;
  form.lat.value = cfg.lat;
  form.lon.value = cfg.lon;
  form.radius.value = String(cfg.radiusKm);
  form.cycle.value = String(cfg.cycle);
  form.demo.checked = !!cfg.demo;
  $('#set-status').textContent =
    state.mode === 'live' ? `Canlı veri: ${state.source}` : state.mode === 'demo' && !cfg.demo ? 'Canlı kaynaklara ulaşılamadı, demo trafik gösteriliyor.' : state.mode === 'demo' ? 'Demo trafik açık.' : '';
  $('#set-results').innerHTML = '';
  sheet.hidden = false;
}
function closeSettings() {
  sheet.hidden = true;
}
$('#gear').addEventListener('click', openSettings);
$('#set-close').addEventListener('click', closeSettings);
sheet.addEventListener('click', (e) => {
  if (e.target === sheet) closeSettings();
});

$('#set-search').addEventListener('click', async () => {
  const q = form.q.value.trim();
  const out = $('#set-results');
  if (q.length < 2) return;
  out.textContent = 'Aranıyor…';
  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=tr&format=json`);
    const data = await res.json();
    const list = data.results || [];
    out.innerHTML = '';
    if (!list.length) out.textContent = 'Sonuç yok.';
    for (const r of list) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = [r.name, r.admin1, r.country].filter(Boolean).join(', ');
      b.addEventListener('click', () => {
        form.label.value = r.name;
        form.lat.value = r.latitude.toFixed(4);
        form.lon.value = r.longitude.toFixed(4);
        out.innerHTML = '';
      });
      out.appendChild(b);
    }
  } catch {
    out.textContent = 'Arama yapılamadı. Enlem ve boylamı elle girebilirsin.';
  }
});

$('#set-here').addEventListener('click', () => {
  const out = $('#set-results');
  if (!navigator.geolocation) {
    out.textContent = 'Bu cihaz konum vermiyor.';
    return;
  }
  out.textContent = 'Konum alınıyor…';
  navigator.geolocation.getCurrentPosition(
    (p) => {
      form.lat.value = p.coords.latitude.toFixed(4);
      form.lon.value = p.coords.longitude.toFixed(4);
      if (!form.label.value.trim() || form.label.value === cfg.label) form.label.value = 'Evin';
      out.textContent = 'Konum alındı.';
    },
    () => {
      out.textContent = 'Konum izni verilmedi.';
    },
    { timeout: 10000 }
  );
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const lat = Number(form.lat.value);
  const lon = Number(form.lon.value);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180) {
    $('#set-results').textContent = 'Enlem ya da boylam geçersiz.';
    return;
  }
  cfg.lat = lat;
  cfg.lon = lon;
  cfg.label = form.label.value.trim() || 'Buranın';
  cfg.radiusKm = Number(form.radius.value) || DEFAULTS.radiusKm;
  cfg.cycle = Number(form.cycle.value) || 0;
  cfg.demo = form.demo.checked;
  saveConfig();
  // Settings win over the address bar from now on.
  history.replaceState(null, '', location.pathname);
  closeSettings();
  feed.mode = 'init';
  feed.lastTry = 0;
  show(current);
  armLoop();
  armCycle();
  refresh();
});

// ---------- go ----------
document.body.classList.toggle('embed', cfg.embed);
show(current);
armLoop();
armCycle();
refresh();
