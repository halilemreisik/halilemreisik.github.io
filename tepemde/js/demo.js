// Synthetic traffic, used when no live source can be reached or when demo mode is on.
// Aircraft cross the configured area on straight lines so every view has something to show.
import { destination } from './geo.js?v=6';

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
  FRA: { iata: 'FRA', city: 'Frankfurt', lat: 50.03, lon: 8.57 },
  VIE: { iata: 'VIE', city: 'Viyana', lat: 48.11, lon: 16.57 },
  CDG: { iata: 'CDG', city: 'Paris', lat: 49.01, lon: 2.55 },
  LIS: { iata: 'LIS', city: 'Lizbon', lat: 38.77, lon: -9.13 },
  DOH: { iata: 'DOH', city: 'Doha', lat: 25.27, lon: 51.61 },
  SIN: { iata: 'SIN', city: 'Singapur', lat: 1.36, lon: 103.99 },
  EWR: { iata: 'EWR', city: 'New York', lat: 40.69, lon: -74.17 },
  LUX: { iata: 'LUX', city: 'Lüksemburg', lat: 49.63, lon: 6.2 },
  HKG: { iata: 'HKG', city: 'Hong Kong', lat: 22.31, lon: 113.91 },
  ARN: { iata: 'ARN', city: 'Stockholm', lat: 59.65, lon: 17.92 },
  ESB: { iata: 'ESB', city: 'Ankara', lat: 40.13, lon: 32.99 },
};

// callsign, registration, type, origin, destination, track, offset km, altitude m, slope m/km, speed km/h, category
const FLIGHTS = [
  ['THY1913', 'TC-LSB', 'A21N', 'IST', 'ZRH', 285, -4, 2400, -38, 420, 'A3'],
  ['SWR160', 'HB-JNA', 'B77W', 'ZRH', 'NRT', 62, 9, 3100, 46, 520, 'A5'],
  ['PGT1105', 'TC-NBA', 'A20N', 'SAW', 'ZRH', 300, 14, 1900, -30, 390, 'A3'],
  ['EDW240', 'HB-IHX', 'A320', 'ZRH', 'PMI', 215, -15, 2800, 40, 470, 'A3'],
  ['BAW712', 'G-EUUE', 'A320', 'LHR', 'ZRH', 118, 20, 2100, -28, 400, 'A3'],
  ['UAE87', 'A6-EUK', 'A388', 'DXB', 'ZRH', 322, -22, 3600, -32, 450, 'A5'],
  ['SXS48', 'TC-SOA', 'B738', 'AYT', 'ZRH', 305, 27, 10650, 0, 840, 'A3'],
  ['KLM1953', 'PH-EZA', 'E190', 'AMS', 'ZRH', 152, -30, 5200, -22, 610, 'A3'],
  ['SVA228', 'HZ-AK31', 'B77W', 'JED', 'LHR', 318, 33, 11280, 0, 880, 'A5'],
  ['DLH1186', 'D-AIBF', 'A319', 'FRA', 'ZRH', 172, 11, 3300, -26, 480, 'A3'],
  ['AUA561', 'OE-LWH', 'E195', 'VIE', 'ZRH', 268, -18, 4100, -24, 560, 'A3'],
  ['AFR1614', 'F-HZUA', 'BCS3', 'CDG', 'ZRH', 96, -9, 2600, -30, 430, 'A3'],
  ['TAP928', 'CS-TVG', 'A20N', 'LIS', 'ZRH', 48, 24, 6400, -20, 700, 'A3'],
  ['QTR95', 'A7-BCM', 'B788', 'DOH', 'ZRH', 330, -27, 4800, -28, 590, 'A5'],
  ['SIA346', '9V-SMF', 'A359', 'SIN', 'ZRH', 308, 36, 7300, -18, 740, 'A5'],
  ['UAL53', 'N676UA', 'B763', 'ZRH', 'EWR', 290, -34, 5600, 36, 650, 'A5'],
  ['CLX784', 'LX-VCF', 'B748', 'LUX', 'HKG', 110, 30, 10900, 0, 900, 'A5'],
  ['SAS1602', 'SE-ROA', 'A20N', 'ZRH', 'ARN', 22, -24, 4300, 38, 600, 'A3'],
  ['THY1938', 'TC-JSK', 'A321', 'ESB', 'ZRH', 278, 18, 8800, -16, 780, 'A3'],
  ['NJE418K', 'CS-DXQ', 'C56X', null, null, 200, 16, 5200, 30, 620, 'A2'],
  ['HBFVT', 'HB-FVT', 'PC12', null, null, 40, -11, 2900, 0, 430, 'A1'],
  ['HBZRC', 'HB-ZRC', 'EC45', null, null, 170, 5, 750, 0, 210, 'A7'],
];

// Sample traffic moves faster than real time so the screen changes while someone is watching.
const PACE = 3;

export function demoAircraft(cfg, now = Date.now()) {
  const reach = cfg.radiusKm * 1.08;
  return FLIGHTS.map((f, i) => {
    const [callsign, reg, type, o, d, track, offset, alt0, slope, speed, category] = f;
    const off = (offset / 40) * cfg.radiusKm;
    const half = Math.sqrt(Math.max(1, reach * reach - off * off));
    const travelled = (now / 3600000) * speed * PACE + i * 17.3;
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
