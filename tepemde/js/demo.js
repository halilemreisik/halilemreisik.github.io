// Synthetic traffic, used when no live source can be reached or when demo mode is on.
// Aircraft cross the configured area on straight lines so every view has something to show.
import { destination } from './geo.js';

const AP = {
  IST: { iata: 'IST', city: 'İstanbul', lat: 41.26, lon: 28.74 },
  SAW: { iata: 'SAW', city: 'İstanbul', lat: 40.9, lon: 29.31 },
  AYT: { iata: 'AYT', city: 'Antalya', lat: 36.9, lon: 30.79 },
  ZRH: { iata: 'ZRH', city: 'Zürih', lat: 47.46, lon: 8.55 },
  NRT: { iata: 'NRT', city: 'Tokyo', lat: 35.77, lon: 140.39 },
  MUC: { iata: 'MUC', city: 'Münih', lat: 48.35, lon: 11.79 },
  PMI: { iata: 'PMI', city: 'Palma', lat: 39.55, lon: 2.74 },
  LHR: { iata: 'LHR', city: 'Londra', lat: 51.47, lon: -0.45 },
  DXB: { iata: 'DXB', city: 'Dubai', lat: 25.25, lon: 55.36 },
  AMS: { iata: 'AMS', city: 'Amsterdam', lat: 52.31, lon: 4.76 },
  JED: { iata: 'JED', city: 'Cidde', lat: 21.68, lon: 39.16 },
};

// callsign, registration, type, origin, destination, track, offset km, altitude m, slope m/km, speed km/h, category
const FLIGHTS = [
  ['THY1913', 'TC-LSB', 'A21N', 'IST', 'ZRH', 285, -6, 2400, -38, 420, 'A3'],
  ['SWR160', 'HB-JNA', 'B77W', 'ZRH', 'NRT', 62, 9, 3100, 46, 520, 'A5'],
  ['PGT1105', 'TC-NBA', 'A20N', 'SAW', 'ZRH', 300, 14, 1900, -30, 390, 'A3'],
  ['EDW240', 'HB-IHX', 'A320', 'ZRH', 'PMI', 215, -15, 2800, 40, 470, 'A3'],
  ['BAW712', 'G-EUUE', 'A320', 'LHR', 'ZRH', 118, 20, 2100, -28, 400, 'A3'],
  ['UAE87', 'A6-EUK', 'A388', 'DXB', 'ZRH', 322, -22, 3600, -32, 450, 'A5'],
  ['SXS48', 'TC-SOA', 'B738', 'AYT', 'ZRH', 305, 27, 10650, 0, 840, 'A3'],
  ['KLM1953', 'PH-EZA', 'E190', 'AMS', 'ZRH', 152, -30, 5200, -22, 610, 'A3'],
  ['SVA228', 'HZ-AK31', 'B77W', 'JED', 'LHR', 318, 33, 11280, 0, 880, 'A5'],
  ['HBFVT', 'HB-FVT', 'PC12', null, null, 40, -11, 2900, 0, 430, 'A1'],
  ['HBZRC', 'HB-ZRC', 'EC45', null, null, 170, 5, 750, 0, 210, 'A7'],
];

export function demoAircraft(cfg, now = Date.now()) {
  const reach = cfg.radiusKm * 1.08;
  return FLIGHTS.map((f, i) => {
    const [callsign, reg, type, o, d, track, offset, alt0, slope, speed, category] = f;
    const off = (offset / 40) * cfg.radiusKm;
    const half = Math.sqrt(Math.max(1, reach * reach - off * off));
    const travelled = (now / 3600000) * speed + i * 17.3;
    const s = (((travelled % (2 * half)) + 2 * half) % (2 * half)) - half; // -half .. +half along the track
    const [lat1, lon1] = destination(cfg.lat, cfg.lon, (track + 90) % 360, off);
    const [lat, lon] = destination(lat1, lon1, s >= 0 ? track : (track + 180) % 360, Math.abs(s));
    const altM = Math.max(300, alt0 + slope * s);
    return {
      hex: 'demo' + i,
      callsign,
      reg,
      type,
      category,
      lat,
      lon,
      altM,
      onGround: false,
      gsKmh: speed,
      track,
      vsMs: (slope * speed) / 3600,
      route: o && d ? { o: AP[o], d: AP[d], flight: null } : null,
    };
  });
}
