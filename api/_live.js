// Live airline traffic from open ADS-B networks: aircraft broadcast this themselves, volunteers receive it.
import { HUBS, RANGES, TYPES } from '../src/hubs.js';

const FEEDS = [
  ['adsb.lol', (lat, lon, r) => `https://api.adsb.lol/v2/lat/${lat}/lon/${lon}/dist/${r}`],
  ['airplanes.live', (lat, lon, r) => `https://api.airplanes.live/v2/point/${lat}/${lon}/${r}`],
];

// Airliner types only. Military, privacy-address and owner-restricted aircraft are dropped, and no registrations are passed on.
export function tidy(raw) {
  return (raw?.ac || []).filter((a) => TYPES[a.t] && !((a.dbFlags | 0) & 13) && Number.isFinite(a.lat) && Number.isFinite(a.lon) && typeof a.alt_baro === 'number' && (a.seen_pos ?? 0) < 60)
    .map((a) => ({ id: TYPES[a.t], t: a.t, flight: String(a.flight || '').trim().slice(0, 8), lat: a.lat, lon: a.lon, alt: a.alt_baro, kt: Math.round(a.gs || 0), hdg: Math.round(a.track ?? a.true_heading ?? 0), climb: Math.round(a.baro_rate ?? a.geom_rate ?? 0) }))
    .slice(0, 400);
}

export async function live(params, fetcher = fetch) {
  const hub = HUBS[params.get('hub')], range = Number(params.get('range'));
  if (!hub || !RANGES.includes(range)) return { status: 400, body: { error: 'Unknown place or range' } };
  for (const [source, url] of FEEDS) {
    try {
      const r = await fetcher(url(hub[1], hub[2], range), { headers: { 'User-Agent': 'firefly-air-race (github.com/pxdns/airplane)', Accept: 'application/json' }, signal: AbortSignal.timeout(7000) });
      if (!r.ok) continue;
      return { status: 200, body: { source, at: Date.now(), aircraft: tidy(await r.json()) } };
    } catch { /* try the next network */ }
  }
  return { status: 502, body: { error: 'The open flight networks did not answer' } };
}
