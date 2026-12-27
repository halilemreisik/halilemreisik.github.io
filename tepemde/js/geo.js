// Small spherical-geometry helpers. Distances in km, angles in degrees.
const R = 6371;
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;

export function distKm(lat1, lon1, lat2, lon2) {
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function bearing(lat1, lon1, lat2, lon2) {
  const y = Math.sin(rad(lon2 - lon1)) * Math.cos(rad(lat2));
  const x = Math.cos(rad(lat1)) * Math.sin(rad(lat2)) - Math.sin(rad(lat1)) * Math.cos(rad(lat2)) * Math.cos(rad(lon2 - lon1));
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

// Point reached from (lat, lon) after dKm along bearing brg.
export function destination(lat, lon, brg, dKm) {
  const d = dKm / R;
  const b = rad(brg);
  const p1 = rad(lat);
  const l1 = rad(lon);
  const p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(b));
  const l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));
  return [deg(p2), ((deg(l2) + 540) % 360) - 180];
}

const COMPASS_TR = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'];
export function compass(brg) {
  return COMPASS_TR[Math.round((((brg % 360) + 360) % 360) / 45) % 8];
}

// Approximate elevation of the sun above the horizon, in degrees.
export function sunElevation(date, lat, lon) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const day = (date.getTime() - start) / 864e5;
  const decl = rad(-23.44) * Math.cos((2 * Math.PI * (day + 10)) / 365);
  const solarHours = date.getUTCHours() + date.getUTCMinutes() / 60 + lon / 15;
  const hourAngle = rad(15 * (solarHours - 12));
  const p = rad(lat);
  return deg(Math.asin(Math.sin(p) * Math.sin(decl) + Math.cos(p) * Math.cos(decl) * Math.cos(hourAngle)));
}

// True when a position plausibly lies on a flight from a to b (all {lat, lon}).
export function onRoute(pos, a, b) {
  const direct = distKm(a.lat, a.lon, b.lat, b.lon);
  const via = distKm(a.lat, a.lon, pos.lat, pos.lon) + distKm(pos.lat, pos.lon, b.lat, b.lon);
  return via <= direct * 1.35 + 150;
}
