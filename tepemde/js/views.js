// The five screens. Each view has a static shell and an update step that only touches what changed,
// so running CSS animations are not restarted on every data refresh.
import { planeSVG } from './plane.js?v=6';
import { compass, sunElevation } from './geo.js?v=6';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const up = (s) => String(s || '').toLocaleUpperCase('tr-TR');
const int = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 });
const one = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const metres = (a) => (a.onGround ? 'yerde' : a.altM == null ? '-' : `${int.format(Math.round(a.altM / 10) * 10)} m`);
const speed = (a) => (a.gsKmh == null ? '-' : `${int.format(Math.round(a.gsKmh / 10) * 10)} km/sa`);
const km = (v) => `${one.format(v)} km`;
const PHASE = { climb: 'tırmanıyor', descent: 'alçalıyor', level: 'düz uçuşta', ground: 'yerde' };
const ARROW = { climb: '↗', descent: '↘', level: '→', ground: '·' };

function setHTML(el, html) {
  if (!el || el.__html === html) return;
  el.__html = html;
  el.innerHTML = html;
}

const planeFor = (a, dirOverride) =>
  planeSVG({
    family: a.info.family,
    colour: (a.airline && a.airline.colour) || '#3d5a80',
    dir: dirOverride ?? (a.track != null && a.track > 180 ? -1 : 1),
  });

const icon = (a) => (a.airline && a.airline.icon ? `<img class="al-icon" src="${esc(a.airline.icon)}" alt="" onerror="this.remove()">` : '');
const airlineName = (a) => (a.airline ? a.airline.name : 'Özel uçuş');
const routeText = (a) => (a.route ? `${up(a.route.o.city)} <i>→</i> ${up(a.route.d.city)}` : '');

const PIN = '<svg class="pin" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5a7.5 7.5 0 0 0-7.5 7.5c0 5.4 7.5 13.5 7.5 13.5s7.5-8.1 7.5-13.5A7.5 7.5 0 0 0 12 1.5z" fill="#ff4d4f"/><circle cx="12" cy="9" r="2.8" fill="#fff"/></svg>';
// The place name as shown in the top bar; with the pin option it is marked as an address.
const place = (ctx) => (ctx.cfg.pin ? PIN : '') + esc(up(ctx.cfg.label));
const sky = (ctx) => (ctx.cfg.pin ? place(ctx) : `${place(ctx)} SEMALARI`);

// titleHtml must already be escaped.
function bar(titleHtml) {
  return `<header class="bar"><span class="bar-l">${titleHtml}</span><span class="bar-r"><i class="dot"></i><span class="status">…</span><span class="clock"></span></span></header>`;
}

function empty(ctx) {
  return `<div class="empty"><b>Gökyüzü şu an sakin</b><span>${esc(ctx.cfg.label)} çevresinde ${int.format(ctx.cfg.radiusKm)} km içinde uçak görünmüyor.</span></div>`;
}

// ---------- Poster ----------
function skyPalette(ctx) {
  const el = sunElevation(new Date(), ctx.cfg.lat, ctx.cfg.lon);
  if (el < -7) return 'night';
  if (el < 3) return 'dusk';
  if (el < 12) return 'golden';
  return 'day';
}

const STARS = Array.from({ length: 46 }, (_, i) => {
  const x = (i * 197.3) % 1280;
  const y = (i * 89.7) % 420;
  return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${i % 5 === 0 ? 1.8 : 1.1}"/>`;
}).join('');

const cloud = (x, y, s) =>
  `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="0" rx="90" ry="26"/><ellipse cx="-34" cy="-18" rx="46" ry="26"/><ellipse cx="26" cy="-26" rx="54" ry="32"/></g>`;

const poster = {
  id: 'poster',
  name: 'Poster',
  shell: (ctx) => `
    <div class="sky">
      <svg class="stars" viewBox="0 0 1280 800" preserveAspectRatio="none">${STARS}</svg>
      <div class="orb"></div>
      <svg class="clouds c1" viewBox="0 0 1280 800">${cloud(130, 170, 1.05)}${cloud(1130, 285, 0.8)}</svg>
      <svg class="clouds c2" viewBox="0 0 1280 800">${cloud(660, 445, 0.65)}${cloud(1190, 430, 0.9)}${cloud(90, 420, 0.55)}</svg>
      <svg class="hills" viewBox="0 0 1280 220" preserveAspectRatio="none">
        <path class="h1" d="M0,150 C160,90 260,120 380,100 C520,76 600,130 760,104 C900,82 1010,128 1130,96 C1200,80 1250,96 1280,90 L1280,220 L0,220 Z"/>
        <path class="h2" d="M0,180 C140,150 300,176 440,156 C620,132 760,178 930,150 C1060,130 1180,160 1280,140 L1280,220 L0,220 Z"/>
      </svg>
    </div>
    ${bar(sky(ctx))}
    <div class="p-plane"></div>
    <div class="p-info"></div>
    <div class="p-compass"></div>`,
  update(root, st, ctx) {
    root.dataset.sky = skyPalette(ctx);
    const a = st.primary;
    if (!a) {
      setHTML(root.querySelector('.p-plane'), '');
      setHTML(root.querySelector('.p-compass'), '');
      setHTML(root.querySelector('.p-info'), empty(ctx));
      return;
    }
    setHTML(root.querySelector('.p-plane'), planeFor(a));
    const meta = [airlineName(a), a.flight, a.info.name].filter(Boolean).map(esc).join(' <i>·</i> ');
    const head = a.route ? routeText(a) : esc(a.flight);
    const sub = a.route ? `${esc(a.route.o.iata)} → ${esc(a.route.d.iata)}` : a.reg && a.reg !== a.flight ? esc(a.reg) : 'rota bilinmiyor';
    setHTML(
      root.querySelector('.p-info'),
      `<div class="p-meta" lang="en">${icon(a)}<span>${meta}</span></div>
       <div class="p-route${head.length > 44 ? ' small' : ''}">${head}</div>
       <div class="p-sub">${sub}</div>
       <div class="p-stats">
         <div><label>İRTİFA</label><b>${metres(a)}</b><small>${PHASE[a.phase]} ${ARROW[a.phase]}</small></div>
         <div><label>HIZ</label><b>${speed(a)}</b><small>yer hızı</small></div>
         <div><label>MESAFE</label><b>${km(a.distKm)}</b><small>${compass(a.bearing)} yönünde</small></div>
       </div>`
    );
    setHTML(
      root.querySelector('.p-compass'),
      `<svg viewBox="-60 -60 120 120"><circle r="46" class="ring"/><text y="-50" class="n">K</text>
         <g transform="rotate(${a.bearing.toFixed(0)})"><path d="M0,-38 L9,-14 L0,-20 L-9,-14 Z" class="needle"/></g><circle r="3.5" class="hub"/></svg>`
    );
  },
};

// ---------- Radar ----------
const RR = 330;
const radar = {
  id: 'radar',
  name: 'Radar',
  shell: (ctx) => `
    ${bar(`RADAR · ${place(ctx)}`)}
    <div class="r-scope">
      <div class="r-sweep"></div>
      <svg viewBox="-360 -360 720 720">
        <circle r="${RR}" class="ring"/><circle r="${(RR * 2) / 3}" class="ring"/><circle r="${RR / 3}" class="ring"/>
        <path d="M-${RR},0 H${RR} M0,-${RR} V${RR}" class="cross"/>
        <text x="0" y="-${RR + 10}" class="card">K</text><text x="${RR + 14}" y="5" class="card">D</text>
        <text x="0" y="${RR + 24}" class="card">G</text><text x="-${RR + 14}" y="5" class="card">B</text>
        <text x="7" y="-${RR / 3 - 15}" class="rk">${int.format(ctx.cfg.radiusKm / 3)} km</text>
        <text x="7" y="-${(RR * 2) / 3 - 15}" class="rk">${int.format((ctx.cfg.radiusKm * 2) / 3)} km</text>
        <text x="7" y="-${RR - 15}" class="rk">${int.format(ctx.cfg.radiusKm)} km</text>
        <path d="M-9,7 V-3 L0,-11 L9,-3 V7 Z" class="home"/>
        <g class="blips"></g>
      </svg>
    </div>
    <aside class="r-side"><h3>EN YAKIN</h3><div class="r-list"></div><div class="r-foot"></div></aside>`,
  update(root, st, ctx) {
    const list = st.airborne;
    const scale = RR / ctx.cfg.radiusKm;
    const blips = list
      .map((a, i) => {
        const r = a.distKm * scale;
        const t = (a.bearing * Math.PI) / 180;
        const x = Math.sin(t) * r;
        const y = -Math.cos(t) * r;
        const label = i < 7 ? `<text x="12" y="-6" class="b-cs">${esc(a.flight)}</text><text x="12" y="9" class="b-alt">${metres(a)}</text>` : '';
        return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})" class="blip${i === 0 ? ' near' : ''}">
          <g transform="rotate(${(a.track ?? 0).toFixed(0)})"><path d="M0,-24 V-10" class="vec"/><path d="M0,-10 L6.5,8 L0,4 L-6.5,8 Z" class="ac"/></g>${label}</g>`;
      })
      .join('');
    setHTML(root.querySelector('.blips'), blips);
    setHTML(
      root.querySelector('.r-list'),
      list
        .slice(0, 6)
        .map(
          (a) => `<div class="r-row"><b>${esc(a.flight)}</b><span>${esc(a.info.code || a.info.name)}</span>
            <em>${km(a.distKm)} ${compass(a.bearing)}</em><small>${a.route ? `${esc(a.route.o.iata)} → ${esc(a.route.d.iata)}` : esc(airlineName(a) || a.reg || '')}</small><small class="r-alt">${metres(a)} ${ARROW[a.phase]}</small></div>`
        )
        .join('') || '<div class="r-none">Görünürde uçak yok</div>'
    );
    setHTML(root.querySelector('.r-foot'), `${list.length} uçak · ${int.format(ctx.cfg.radiusKm)} km çevre`);
  },
};

// ---------- Split-flap ----------
let flapPrev = {};
const FLAP_CHARS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-,.';

// Tiles are drawn showing their previous character; runFlaps() then steps each changed tile
// through the drum order (A, B, C ...) to its new character, one falling flap per step.
function tiles(key, text, len, cls = '') {
  const chars = Array.from(String(text).toUpperCase().padEnd(len, ' ')).slice(0, len);
  const prev = flapPrev[key] || [];
  flapPrev[key] = chars;
  return `<span class="tiles ${cls}">${chars
    .map((c, i) => {
      const from = prev[i] ?? ' ';
      const face = from === ' ' ? '' : esc(from);
      return `<span class="tile" data-from="${esc(from)}" data-to="${esc(c)}"><span class="h top"><b>${face}</b></span><span class="h bot"><b>${face}</b></span></span>`;
    })
    .join('')}</span>`;
}

function flapSequence(from, to) {
  const n = FLAP_CHARS.length;
  const a = FLAP_CHARS.indexOf(from);
  const b = FLAP_CHARS.indexOf(to);
  if (a < 0 || b < 0) return [to];
  const steps = Math.min((b - a + n) % n, 9);
  const out = [];
  for (let k = steps - 1; k >= 0; k -= 1) out.push(FLAP_CHARS[(b - k + n) % n]);
  return out;
}

function flapStep(tile, current, seq, k) {
  if (!tile.isConnected || k >= seq.length) return;
  const next = seq[k];
  const last = k === seq.length - 1;
  const ms = last ? 260 : 115;
  const glyph = (c) => (c === ' ' ? '' : c);
  const leaf = (cls, c) => {
    const el = document.createElement('span');
    el.className = cls;
    const b = document.createElement('b');
    b.textContent = glyph(c);
    el.appendChild(b);
    return el;
  };
  tile.style.setProperty('--d', `${ms}ms`);
  tile.classList.toggle('last', last);
  tile.querySelector('.h.top b').textContent = glyph(next); // shows behind the falling upper leaf
  const upper = leaf('f top', current);
  const lower = leaf('f bot', next);
  tile.append(upper, lower);
  setTimeout(() => {
    const bottom = tile.querySelector('.h.bot b');
    if (bottom) bottom.textContent = glyph(next);
    upper.remove();
    lower.remove();
    flapStep(tile, next, seq, k + 1);
  }, ms);
}

function runFlaps(root) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const group of root.querySelectorAll('.tiles')) {
    group.querySelectorAll('.tile').forEach((tile, i) => {
      const { from, to } = tile.dataset;
      if (from === to) return;
      if (still) {
        for (const b of tile.querySelectorAll('.h b')) b.textContent = to === ' ' ? '' : to;
        return;
      }
      setTimeout(() => flapStep(tile, from, flapSequence(from, to), 0), 90 + i * 85);
    });
  }
}

const flap = {
  id: 'flap',
  name: 'Split-Flap',
  shell: (ctx) => {
    flapPrev = {}; // every visit starts with a full cascade from blank tiles
    return `${bar(sky(ctx))}<div class="f-body"></div>`;
  },
  update(root, st, ctx) {
    const a = st.primary;
    const body = root.querySelector('.f-body');
    if (!a) {
      flapPrev = {};
      setHTML(body, empty(ctx));
      return;
    }
    const key = `${a.hex}|${a.flight}|${a.route ? a.route.o.iata + a.route.d.iata : ''}|${Math.round((a.altM || 0) / 10)}|${Math.round((a.gsKmh || 0) / 10)}|${a.distKm.toFixed(1)}`;
    if (body.__key === key) return;
    body.__key = key;
    const o = a.route ? a.route.o : null;
    const d = a.route ? a.route.d : null;
    const html = `
      <div class="f-route">
        <div>${tiles('o', o ? o.iata : '---', 3, 'xl')}<label>${esc(o ? o.city : 'Kalkış bilinmiyor')}</label></div>
        <div class="f-arrow">→</div>
        <div>${tiles('d', d ? d.iata : '---', 3, 'xl')}<label>${esc(d ? d.city : 'Varış bilinmiyor')}</label></div>
        <div class="f-flight">${tiles('f', a.flight, 7, 'md')}<label>${icon(a)}${esc([airlineName(a), a.info.name].filter(Boolean).join(' · '))}</label></div>
      </div>
      <div class="f-plane">${planeFor(a)}</div>
      <div class="f-stats">
        <div>${tiles('alt', a.onGround || a.altM == null ? '' : String(Math.round(a.altM / 10) * 10).padStart(5, ' '), 5)}<label>metre · ${PHASE[a.phase]}</label></div>
        <div>${tiles('spd', a.gsKmh == null ? '' : String(Math.round(a.gsKmh / 10) * 10).padStart(4, ' '), 4)}<label>km/sa</label></div>
        <div>${tiles('dst', one.format(a.distKm).padStart(5, ' '), 5)}<label>km uzakta · ${compass(a.bearing)}</label></div>
      </div>`;
    body.innerHTML = html;
    runFlaps(body);
  },
};

// ---------- Tower list ----------
const tower = {
  id: 'tower',
  name: 'Kule',
  shell: (ctx) => `${bar(`KULE · ${place(ctx)}`)}<div class="t-rows"></div><footer class="t-foot"></footer>`,
  update(root, st, ctx) {
    const list = st.aircraft;
    setHTML(
      root.querySelector('.t-rows'),
      list
        .slice(0, 7)
        .map(
          (a) => `<div class="t-row ${a.phase}">
            <div class="t-cs"><b>${esc(a.flight)}</b><small>${esc([a.callsign !== a.flight ? a.callsign : '', a.reg, a.info.code].filter(Boolean).join(' · '))}</small></div>
            <div class="t-rt"><b>${a.route ? `${esc(a.route.o.iata)} → ${esc(a.route.d.iata)}` : esc(airlineName(a) || a.info.name)}</b><small>${a.route ? `${esc(a.route.o.city)} → ${esc(a.route.d.city)}` : a.route === null && a.callsign ? 'rota bilinmiyor' : ''}</small></div>
            <div class="t-num"><b>${metres(a)} ${ARROW[a.phase]}</b><small>${speed(a)}</small></div>
            <div class="t-num"><b>${km(a.distKm)}</b><small>${compass(a.bearing)} yönünde</small></div>
          </div>`
        )
        .join('') || empty(ctx)
    );
    setHTML(
      root.querySelector('.t-foot'),
      `<span><i class="k climb"></i>tırmanıyor</span><span><i class="k level"></i>düz uçuş</span><span><i class="k descent"></i>alçalıyor</span><span><i class="k ground"></i>yerde</span>
       <em>${list.length} uçak · ${int.format(ctx.cfg.radiusKm)} km çevre</em>`
    );
  },
};

// ---------- Spotter card ----------
const spotter = {
  id: 'spotter',
  name: 'Spotter',
  shell: (ctx) => `${bar(`SPOTTER KARTI · ${place(ctx)}`)}<div class="s-card"></div>`,
  update(root, st, ctx) {
    const a = st.primary;
    const card = root.querySelector('.s-card');
    if (!a) {
      setHTML(card, empty(ctx));
      return;
    }
    const rows = [
      ['TESCİL', a.reg || '-'],
      ['HAVAYOLU', airlineName(a) || '-'],
      ['ÜRETİCİ', a.info.maker || '-'],
      ['İLK UÇUŞ', a.info.first || '-'],
      ['UZUNLUK', a.info.length ? `${one.format(a.info.length)} m` : '-'],
      ['KANAT AÇIKLIĞI', a.info.span ? `${one.format(a.info.span)} m` : '-'],
      ['GÖRÜLDÜ', ctx.seenAt(a)],
    ];
    setHTML(
      card,
      `<div class="s-left"><div class="s-art">${planeFor(a, 1)}</div>
         <h2>${esc(a.info.name.toUpperCase())}</h2>
         <p>${icon(a)}${esc(a.flight)}${a.route ? ` · ${esc(a.route.o.city)} → ${esc(a.route.d.city)}` : ''}</p></div>
       <dl class="s-right">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
       <div class="s-no">Bugünün ${ctx.seenIndex(a)}. uçağı</div>`
    );
  },
};

export const VIEWS = [poster, radar, flap, tower, spotter];

// Plain-text summary of one aircraft, for a page that embeds the frame and wants to caption it.
export function summarize(a) {
  if (!a) return null;
  return {
    flight: a.flight,
    airline: airlineName(a),
    icon: (a.airline && a.airline.icon) || '',
    type: a.info.name,
    route: a.route ? `${a.route.o.city} → ${a.route.d.city}` : '',
    codes: a.route ? `${a.route.o.iata} → ${a.route.d.iata}` : '',
    altitude: metres(a),
    phase: `${PHASE[a.phase]} ${ARROW[a.phase]}`,
    speed: speed(a),
    distance: `${km(a.distKm)} ${compass(a.bearing)}`,
  };
}
