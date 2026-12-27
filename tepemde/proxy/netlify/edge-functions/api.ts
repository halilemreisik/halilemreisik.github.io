// Tepemde data bridge: fetches flight data server-side so the web page does not depend on the
// upstream services allowing cross-origin browser requests. Responses are passed through unparsed.
import type { Config } from "@netlify/edge-functions";

const ALLOWED_ORIGINS = [
  /^https:\/\/halilemreisik\.github\.io$/,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/,
  /^http:\/\/[a-z0-9-]+\.local(:\d+)?$/,
];
const UA = "tepemde-bridge/1.0 (personal flight frame)";

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  const headers: Record<string, string> = { vary: "Origin", "access-control-expose-headers": "x-tepemde-source" };
  if (ALLOWED_ORIGINS.some((re) => re.test(origin))) headers["access-control-allow-origin"] = origin;
  return headers;
}

function json(req: Request, status: number, body: unknown, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...cors(req), ...extra },
  });
}

async function upstream(url: string, ms: number): Promise<Response | null> {
  try {
    const res = await fetch(url, { headers: { accept: "application/json", "user-agent": UA }, signal: AbortSignal.timeout(ms) });
    return res;
  } catch {
    return null;
  }
}

// Positions around a point. Tries the community ADS-B APIs in turn and streams the first good answer.
async function point(req: Request, url: URL) {
  const lat = Number(url.searchParams.get("lat"));
  const lon = Number(url.searchParams.get("lon"));
  const nm = Math.round(Number(url.searchParams.get("nm")));
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || !(nm >= 1 && nm <= 250)) {
    return json(req, 400, { error: "lat, lon and nm (1-250) are required" });
  }
  const la = lat.toFixed(3);
  const lo = lon.toFixed(3);
  const sources: [string, string][] = [
    ["adsb.lol", `https://api.adsb.lol/v2/point/${la}/${lo}/${nm}`],
    ["airplanes.live", `https://api.airplanes.live/v2/point/${la}/${lo}/${nm}`],
    ["adsb.fi", `https://opendata.adsb.fi/api/v3/lat/${la}/lon/${lo}/dist/${nm}`],
  ];
  const tried: string[] = [];
  for (const [name, target] of sources) {
    const res = await upstream(target, 6000);
    if (res && res.ok && (res.headers.get("content-type") ?? "").includes("json")) {
      return new Response(res.body, {
        status: 200,
        headers: {
          "content-type": "application/json; charset=utf-8",
          "cache-control": "public, max-age=0, must-revalidate",
          "netlify-cdn-cache-control": "public, s-maxage=8",
          "x-tepemde-source": name,
          ...cors(req),
        },
      });
    }
    tried.push(`${name}:${res ? res.status : "unreachable"}`);
    await res?.body?.cancel();
  }
  return json(req, 502, { error: "no upstream answered", tried });
}

// Route (by callsign) and airframe (by hex code) lookups from adsbdb. Long-lived, so cached at the CDN.
async function lookup(req: Request, kind: "callsign" | "aircraft", id: string) {
  const ok = kind === "callsign" ? /^[A-Z0-9]{2,8}$/.test(id) : /^[0-9a-f]{6}$/.test(id);
  if (!ok) return json(req, 400, { error: "bad id" });
  const res = await upstream(`https://api.adsbdb.com/v0/${kind}/${id}`, 8000);
  if (!res) return json(req, 502, { error: "adsbdb unreachable" });
  if (res.status !== 200 && res.status !== 404) {
    await res.body?.cancel();
    return json(req, 502, { error: "adsbdb answered " + res.status });
  }
  const ttl = res.status === 404 ? 3600 : kind === "callsign" ? 86400 : 604800;
  return new Response(res.body, {
    status: res.status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=0, must-revalidate",
      "netlify-cdn-cache-control": `public, s-maxage=${ttl}`,
      ...cors(req),
    },
  });
}

export default async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...cors(req), "access-control-allow-methods": "GET" } });
  if (req.method !== "GET") return json(req, 405, { error: "GET only" });
  const url = new URL(req.url);
  const parts = url.pathname.split("/").filter(Boolean); // ["api", "point"] or ["api", "callsign", "THY1913"]
  if (parts[1] === "point") return point(req, url);
  if (parts[1] === "callsign" && parts[2]) return lookup(req, "callsign", parts[2].toUpperCase());
  if (parts[1] === "aircraft" && parts[2]) return lookup(req, "aircraft", parts[2].toLowerCase());
  return json(req, 404, { error: "unknown endpoint" });
};

export const config: Config = { path: ["/api/point", "/api/callsign/*", "/api/aircraft/*"], cache: "manual" };
