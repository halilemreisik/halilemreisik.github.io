// Data layer: live ADS-B positions from community APIs, route and aircraft lookups, demo fallback.
import { AIRLINES } from './airlines.js?v=6';
import { distKm, bearing, onRoute } from './geo.js?v=6';
import { typeInfo } from './types.js?v=6';
import { demoAircraft } from './demo.js?v=6';

const KT = 1.852; // knots -> km/h
const FT = 0.3048; // feet -> m
const FPM = 0.00508; // ft/min -> m/s

// Airlines the catalogue does not carry. Same shape as AIRLINES.
const EXTRA = {
  EDW: { n: 'Edelweiss Air', i: 'WK', c: '#c8102e', s: '' },
  EZS: { n: 'easyJet', i: 'DS', c: '#ff6600', s: 'easyjet' },
  EJU: { n: 'easyJet', i: 'EC', c: '#ff6600', s: 'easyjet' },
  SXS: { n: 'SunExpress', i: 'XQ', c: '#0d3c87', s: '' },
  FDX: { n: 'FedEx', i: 'FX', c: '#4d148c', s: '' },
  BCS: { n: 'DHL', i: 'QY', c: '#d40511', s: '' },
  DHK: { n: 'DHL', i: 'D0', c: '#d40511', s: '' },
  CTN: { n: 'Croatia Airlines', i: 'OU', c: '#0a3a7e', s: '' },
  RJA: { n: 'Royal Jordanian', i: 'RJ', c: '#2b2b2b', s: '' },
  CAI: { n: 'Corendon Airlines', i: 'XC', c: '#e30613', s: '' },
  FHY: { n: 'Freebird Airlines', i: 'FH', c: '#0079c2', s: '' },
  NJE: { n: 'NetJets', i: '', c: '#1c1c1c', s: '' },
  TVF: { n: 'Transavia', i: 'TO', c: '#00b85c', s: '' },
  IBS: { n: 'Iberia Express', i: 'I2', c: '#d7192d', s: '' },
  CSA: { n: 'Czech Airlines', i: 'OK', c: '#0f4d92', s: '' },
};

const FALLBACK_COLOURS = ['#1f6feb', '#d1495b', '#2a9d8f', '#e07a1f', '#6a4c93', '#3a7d44', '#b5179e', '#0077b6'];
const CDN = 'https://cdn.jsdelivr.net/npm/soaring-symbols@0.6/dist/airlines/';

export function airlineFor(callsign) {
  const m = /^([A-Z]{3})\d/.exec(callsign || '');
  if (!m) return null;
  const icao = m[1];
  const a = AIRLINES[icao] || EXTRA[icao];
  if (!a) {
    let h = 0;
    for (const ch of icao) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return { icao, name: '', iata: '', colour: FALLBACK_COLOURS[h % FALLBACK_COLOURS.length], icon: '' };
  }
  return { icao, name: a.n, iata: a.i, colour: a.c || '#3d5a80', icon: a.s ? `${CDN}${a.s}/icon.svg` : '' };
}

// Turkish names for cities the route API returns in English.
const CITY_TR = {
  Zurich: 'Zürih', Geneva: 'Cenevre', Istanbul: 'İstanbul', Izmir: 'İzmir', Vienna: 'Viyana', Munich: 'Münih',
  London: 'Londra', Rome: 'Roma', Athens: 'Atina', 'Frankfurt am Main': 'Frankfurt', Cologne: 'Köln',
  Brussels: 'Brüksel', Copenhagen: 'Kopenhag', Moscow: 'Moskova', Cairo: 'Kahire', Jeddah: 'Cidde', Medina: 'Medine',
  Mecca: 'Mekke', Lisbon: 'Lizbon', Prague: 'Prag', Warsaw: 'Varşova', Budapest: 'Budapeşte', Bucharest: 'Bükreş',
  Belgrade: 'Belgrad', Sofia: 'Sofya', Venice: 'Venedik', Milan: 'Milano', Naples: 'Napoli', Nice: 'Nis',
  Marseille: 'Marsilya', Baku: 'Bakü', Tbilisi: 'Tiflis', Tehran: 'Tahran', Beijing: 'Pekin', Singapore: 'Singapur',
  Thessaloniki: 'Selanik', Nicosia: 'Lefkoşa', Tirana: 'Tiran', Sarajevo: 'Saraybosna', Skopje: 'Üsküp',
  Pristina: 'Priştine', Barcelona: 'Barselona', Florence: 'Floransa', Damascus: 'Şam', Baghdad: 'Bağdat',
  Alexandria: 'İskenderiye', Tunis: 'Tunus', Algiers: 'Cezayir', Casablanca: 'Kazablanka', Edinburgh: 'Edinburg',
  Riyadh: 'Riyad', Kuwait: 'Kuveyt', Amman: 'Amman', Beirut: 'Beyrut', Tashkent: 'Taşkent', Almaty: 'Almatı',
};
const cityTr = (name) => CITY_TR[name] || name || '';

// ---------- live sources ----------
function fromV2(d) {
  const list = d.ac || d.aircraft || [];
  return list.map((a) => {
    const ground = a.alt_baro === 'ground';
    const altFt = typeof a.alt_baro === 'number' ? a.alt_baro : typeof a.alt_geom === 'number' ? a.alt_geom : null;
    const rate = typeof a.baro_rate === 'number' ? a.baro_rate : typeof a.geom_rate === 'number' ? a.geom_rate : 0;
    const pos = a.lat != null ? a : a.lastPosition || {};
    return {
      hex: String(a.hex || '').replace('~', '').toLowerCase(),
      callsign: (a.flight || '').trim().toUpperCase(),
      reg: a.r || '',
      type: a.t || '',
      desc: a.desc || '',
      category: a.category || '',
      lat: pos.lat,
      lon: pos.lon,
      altM: ground || altFt == null ? null : altFt * FT,
      onGround: ground,
      gsKmh: typeof a.gs === 'number' ? a.gs * KT : null,
      track: typeof a.track === 'number' ? a.track : typeof a.true_heading === 'number' ? a.true_heading : null,
      vsMs: rate * FPM,
    };
  });
}

function fromOpenSky(d) {
  return (d.states || []).map((s) => ({
    hex: String(s[0] || '').toLowerCase(),
    callsign: (s[1] || '').trim().toUpperCase(),
    reg: '',
    type: '',
    desc: '',
    category: '',
    lat: s[6],
    lon: s[5],
    altM: s[8] ? null : s[7] ?? s[13] ?? null,
    onGround: !!s[8],
    gsKmh: typeof s[9] === 'number' ? s[9] * 3.6 : null,
    track: typeof s[10] === 'number' ? s[10] : null,
    vsMs: typeof s[11] === 'number' ? s[11] : 0,
  }));
}

const nm = (cfg) => Math.min(250, Math.max(1, Math.ceil(cfg.radiusKm / KT)));
const fix = (n) => Number(n).toFixed(4);

// The bridge is a small edge function (see proxy/) that fetches the same community APIs server-side.
// Browsers reach it even when the APIs themselves refuse cross-origin requests; the direct sources
// stay in the list as a fallback.
const BRIDGE = 'https://tepemde-kopru.netlify.app/api';

export const SOURCES = [
  { id: 'köprü', bridge: true, url: (c) => `${BRIDGE}/point?lat=${Number(c.lat).toFixed(3)}&lon=${Number(c.lon).toFixed(3)}&nm=${nm(c)}`, parse: fromV2 },
  { id: 'adsb.lol', url: (c) => `https://api.adsb.lol/v2/point/${fix(c.lat)}/${fix(c.lon)}/${nm(c)}`, parse: fromV2 },
  { id: 'airplanes.live', url: (c) => `https://api.airplanes.live/v2/point/${fix(c.lat)}/${fix(c.lon)}/${nm(c)}`, parse: fromV2 },
  { id: 'adsb.fi', url: (c) => `https://opendata.adsb.fi/api/v3/lat/${fix(c.lat)}/lon/${fix(c.lon)}/dist/${nm(c)}`, parse: fromV2 },
  {
    id: 'opensky',
    url: (c) => {
      const dLat = c.radiusKm / 111;
      const dLon = c.radiusKm / (111 * Math.max(0.2, Math.cos((c.lat * Math.PI) / 180)));
      return `https://opensky-network.org/api/states/all?lamin=${fix(c.lat - dLat)}&lomin=${fix(c.lon - dLon)}&lamax=${fix(c.lat + dLat)}&lomax=${fix(c.lon + dLon)}`;
    },
    parse: fromOpenSky,
  },
];

async function getJsonVia(url, ms = 8000) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctl.signal, cache: 'no-store' });
    if (!res.ok) {
      const err = new Error('HTTP ' + res.status);
      err.status = res.status;
      throw err;
    }
    return { data: await res.json(), via: res.headers.get('x-tepemde-source') || '' };
  } finally {
    clearTimeout(timer);
  }
}
const getJson = async (url, ms) => (await getJsonVia(url, ms)).data;

// adsbdb lookups go through the bridge first; a definite "unknown" (404) is final, anything else
// falls back to asking adsbdb directly.
async function adsbdb(kind, id) {
  try {
    return await getJson(`${BRIDGE}/${kind}/${encodeURIComponent(id)}`);
  } catch (e) {
    if (e.status === 404 || e.status === 400) throw e;
    return getJson(`https://api.adsbdb.com/v0/${kind}/${encodeURIComponent(id)}`);
  }
}

// ---------- lookups (routes, aircraft), cached in localStorage ----------
function store(key, ttlMs, cap) {
  let map = {};
  try {
    map = JSON.parse(localStorage.getItem(key) || '{}') || {};
  } catch {
    map = {};
  }
  let timer = null;
  const save = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const keys = Object.keys(map);
      if (keys.length > cap) keys.sort((a, b) => map[a].t - map[b].t).slice(0, keys.length - cap).forEach((k) => delete map[k]);
      try {
        localStorage.setItem(key, JSON.stringify(map));
      } catch {
        /* storage full or unavailable: keep the in-memory copy */
      }
    }, 500);
  };
  return {
    get(k) {
      const e = map[k];
      if (!e) return undefined;
      if (Date.now() - e.t > ttlMs) {
        delete map[k];
        return undefined;
      }
      return e.v;
    },
    set(k, v) {
      map[k] = { t: Date.now(), v };
      save();
    },
  };
}

const routes = store('tepemde.routes.v1', 24 * 3600e3, 400);
const airframes = store('tepemde.airframes.v1', 30 * 24 * 3600e3, 600);
const pending = new Set();
const queue = [];
let lookupErrors = 0;
let lookupPausedUntil = 0;
let onLookup = () => {};

function enqueue(key, job) {
  if (pending.has(key) || Date.now() < lookupPausedUntil) return;
  pending.add(key);
  queue.push(async () => {
    try {
      await job();
      lookupErrors = 0;
    } catch (e) {
      if (e.status) {
        // rate limit or server trouble: give the service a rest
        lookupPausedUntil = Date.now() + 2 * 60e3;
      } else {
        // network or CORS failure: back off instead of hammering the service
        lookupErrors += 1;
        if (lookupErrors >= 3) lookupPausedUntil = Date.now() + 10 * 60e3;
      }
    } finally {
      pending.delete(key);
    }
  });
}

setInterval(() => {
  const job = queue.shift();
  if (job) job().then(() => onLookup());
}, 1100);

const airport = (a) =>
  a && a.iata_code
    ? { iata: a.iata_code, icao: a.icao_code, city: cityTr(a.municipality), name: a.name, lat: a.latitude, lon: a.longitude }
    : null;

function lookupRoute(callsign) {
  enqueue('r:' + callsign, async () => {
    try {
      const d = await adsbdb('callsign', callsign);
      const fr = d && d.response && d.response.flightroute;
      const o = airport(fr && fr.origin);
      const dst = airport(fr && fr.destination);
      routes.set(callsign, o && dst ? { o, d: dst, flight: fr.callsign_iata || null, airline: (fr.airline && fr.airline.name) || '' } : null);
    } catch (e) {
      if (e.status === 404 || e.status === 400) routes.set(callsign, null);
      else throw e;
    }
  });
}

function lookupAirframe(hex) {
  enqueue('a:' + hex, async () => {
    try {
      const d = await adsbdb('aircraft', hex);
      const a = d && d.response && d.response.aircraft;
      airframes.set(hex, a ? { reg: a.registration || '', type: a.icao_type || '', desc: [a.manufacturer, a.type].filter(Boolean).join(' '), owner: a.registered_owner || '' } : null);
    } catch (e) {
      if (e.status === 404 || e.status === 400) airframes.set(hex, null);
      else throw e;
    }
  });
}

// ---------- the feed ----------
function phaseOf(a) {
  if (a.onGround) return 'ground';
  if (a.vsMs > 2.5) return 'climb';
  if (a.vsMs < -2.5) return 'descent';
  return 'level';
}

function flightLabel(a) {
  // adsbdb sometimes returns a bare number here when it lacks the airline's IATA code
  if (a.route && /^[A-Z0-9]{2}\d/.test(a.route.flight || '') && !/^\d+$/.test(a.route.flight)) return a.route.flight;
  const m = /^([A-Z]{3})(\d{1,4})$/.exec(a.callsign || '');
  if (m && a.airline && a.airline.iata) return a.airline.iata + String(Number(m[2]));
  if (a.reg && (!a.callsign || a.callsign === a.reg.replace(/-/g, ''))) return a.reg;
  return a.callsign || a.hex.toUpperCase();
}

// The aircraft the single-plane views show: the nearest one, with a preference for airline
// flights and known routes so a distant-but-interesting flight can beat a marginally closer one.
function pickPrimary(airborne) {
  let best = null;
  let bestScore = Infinity;
  for (const a of airborne) {
    const score = a.distKm * (a.airline ? 1 : 1.6) * (a.route ? 0.85 : 1);
    if (score < bestScore) {
      best = a;
      bestScore = score;
    }
  }
  return best;
}

export class Feed {
  constructor(cfg, onChange) {
    this.cfg = cfg;
    this.index = 0;
    this.raw = [];
    this.mode = 'init'; // init | live | demo
    this.source = '';
    this.lastLive = 0;
    this.lastTry = 0;
    this.updated = 0;
    onLookup = () => onChange(this.snapshot());
  }

  async tick() {
    const now = Date.now();
    const cfg = this.cfg;
    if (cfg.demo) {
      this.mode = 'demo';
      this.source = 'demo';
      this.raw = demoAircraft(cfg, now);
      this.updated = now;
      return this.snapshot();
    }
    // While falling back to the demo, retry the live sources once a minute only.
    const retryDue = this.mode !== 'demo' || now - this.lastTry > 60e3;
    if (retryDue) {
      this.lastTry = now;
      let ok = false;
      for (let i = 0; i < SOURCES.length && !ok; i += 1) {
        const src = SOURCES[(this.index + i) % SOURCES.length];
        try {
          const { data, via } = await getJsonVia(src.url(cfg), src.bridge ? 20000 : 8000);
          const list = src.parse(data);
          this.index = (this.index + i) % SOURCES.length;
          this.raw = list;
          this.mode = 'live';
          this.source = src.bridge && via ? `${via}, köprü üzerinden` : src.id;
          this.lastLive = now;
          this.updated = now;
          ok = true;
        } catch {
          /* try the next source */
        }
      }
      if (!ok && now - this.lastLive > 45e3) this.mode = 'demo';
    }
    if (this.mode === 'demo') {
      this.source = 'demo';
      this.raw = demoAircraft(cfg, now);
      this.updated = now;
    }
    return this.snapshot();
  }

  snapshot() {
    const cfg = this.cfg;
    const live = this.mode === 'live';
    const list = [];
    for (const r of this.raw) {
      if (typeof r.lat !== 'number' || typeof r.lon !== 'number') continue;
      if (r.onGround && !r.callsign && !r.reg) continue; // unnamed ground traffic, mostly airport vehicles
      if (r.type === 'GND' || r.type === 'TWR' || /^C[0-3]$/.test(r.category || '')) continue; // service vehicles, fixed transmitters
      const d = distKm(cfg.lat, cfg.lon, r.lat, r.lon);
      if (d > cfg.radiusKm) continue;
      const a = { ...r, distKm: d, bearing: bearing(cfg.lat, cfg.lon, r.lat, r.lon) };
      if (live) {
        const frame = airframes.get(a.hex);
        if (frame) {
          a.reg = a.reg || frame.reg;
          a.type = a.type || frame.type;
          a.desc = a.desc || frame.desc;
        }
      }
      a.airline = airlineFor(a.callsign);
      a.info = typeInfo(a.type, a.category, a.desc);
      a.phase = phaseOf(a);
      if (live && a.callsign) {
        const rt = routes.get(a.callsign);
        a.route = rt && onRoute(a, rt.o, rt.d) ? rt : null;
        if (a.route && a.airline && !a.airline.name && rt.airline) a.airline = { ...a.airline, name: rt.airline };
      }
      a.flight = flightLabel(a);
      list.push(a);
    }
    list.sort((x, y) => x.distKm - y.distKm);
    if (live) {
      for (const a of list.slice(0, 10)) {
        if (a.callsign && /^[A-Z]{3}\d/.test(a.callsign) && routes.get(a.callsign) === undefined) lookupRoute(a.callsign);
        if ((!a.type || !a.reg) && /^[0-9a-f]{6}$/.test(a.hex) && airframes.get(a.hex) === undefined) lookupAirframe(a.hex);
      }
    }
    const airborne = list.filter((a) => !a.onGround);
    return {
      mode: this.mode,
      source: this.source,
      updated: this.updated,
      aircraft: list,
      airborne,
      primary: pickPrimary(airborne),
    };
  }
}
