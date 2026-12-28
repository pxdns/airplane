// Airline flights around the world from open ADS-B networks, joined to an open route table.
import { readFileSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';
import { TYPES } from '../src/hubs.js';
import { fit } from '../src/geo.js';

const UA = { 'User-Agent': 'firefly-air-race (github.com/pxdns/airplane)', Accept: 'application/json' };
const get = (url, fetcher, ms) => fetcher(url, { headers: UA, signal: AbortSignal.timeout(ms) }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });

let T; const nums = new Map();
export function tables() { return T ||= JSON.parse(brotliDecompressSync(readFileSync(new URL('./_data/routes.json.br', import.meta.url)))); }
export function listed(cs) { const t = tables(), a = cs.slice(0, 3); if (!t.routes[a]) return null; if (!nums.has(a)) nums.set(a, new Map(t.routes[a].split(',').map((r) => { const i = r.indexOf('='); return [r.slice(0, i), r.slice(i + 1)]; }))); return nums.get(a).get(cs.slice(3).replace(/^0+(?=.)/, ''))?.split('-') || nums.get(a).get(cs.slice(3))?.split('-') || null; }

// Listening circles, 250 nautical miles each, in the order they load
export const PARTS = [
  [[51,-1],[48,8],[52,16],[44,2],[41,13],[40,-5],[56,12],[59,25],[46,24],[38,24]],
  [[41,-75],[34,-84],[42,-87],[32,-97],[40,-105],[34,-118],[45,-122],[27,-81],[45,-74],[38,-95]],
  [[-34,151],[-37,144],[-27,153],[-32,116],[-41,174],[1,104],[14,101],[14,121],[-7,107],[-19,146]],
  [[35,139],[37,127],[31,121],[40,116],[23,113],[25,121],[30,104],[43,142],[33,131],[34,109]],
  [[25,55],[28,77],[19,73],[13,78],[22,88],[41,29],[31,35],[24,46],[25,68],[41,45]],
  [[-23,-46],[-34,-58],[5,-74],[19,-99],[-12,-77],[-33,-71],[-26,28],[30,31],[6,3],[-1,37]],
  [[64,-20],[52,-9],[33,-7],[28,-15],[49,-97],[53,-113],[21,-157],[18,-66],[55,37],[60,-150]],
];

function finish(raw, source, at) { const t = tables(), seen = new Set(), flights = [], ap = {}, al = {}; for (const f of raw) { if (seen.has(f.cs)) continue; seen.add(f.cs); const stops = listed(f.cs); if (!f.type && !stops) continue; const r = stops && fit(stops, (c) => t.airports[c], f); if (r) for (const c of r.slice(0, 2)) ap[c] = t.airports[c]; const k = f.cs.slice(0, 3); al[k] = t.airlines[k]; flights.push([f.cs, f.type, +f.lat.toFixed(3), +f.lon.toFixed(3), f.alt, f.kt, f.hdg, f.climb, ...(r || [0, 0, 0])]); } return { source, at, flights, airports: ap, airlines: al }; }
const known = (cs) => /^[A-Z]{3}[0-9]/.test(cs) && !!tables().airlines[cs.slice(0, 3)];

// Airliners with an airline callsign. Military, privacy and owner-restricted aircraft are dropped.
export const clean = (ac) => (ac || []).filter((a) => TYPES[a.t] && !((a.dbFlags | 0) & 13) && Number.isFinite(a.lat) && Number.isFinite(a.lon) && typeof a.alt_baro === 'number' && a.gs > 60 && a.gs < 700 && (a.seen_pos ?? 0) < 90).map((a) => ({ cs: String(a.flight || '').trim(), type: a.t, lat: a.lat, lon: a.lon, alt: a.alt_baro, kt: Math.round(a.gs), hdg: Math.round(a.track ?? a.true_heading ?? 0), climb: Math.round(a.baro_rate ?? a.geom_rate ?? 0) })).filter((f) => known(f.cs));

export async function world(params, fetcher = fetch) {
  const p = params.get('part');
  if (p === 'wide') { try { const j = await get('https://opensky-network.org/api/states/all', fetcher, 9000); const raw = (j.states || []).filter((s) => !s[8] && Number.isFinite(s[5]) && Number.isFinite(s[6]) && s[9] > 30 && s[9] < 360).map((s) => ({ cs: String(s[1] || '').trim(), type: '', lat: s[6], lon: s[5], alt: Math.round((s[7] ?? s[13] ?? 0) * 3.28084), kt: Math.round(s[9] * 1.94384), hdg: Math.round(s[10] || 0), climb: Math.round((s[11] || 0) * 196.85) })).filter((f) => known(f.cs)); return { status: 200, body: finish(raw, 'OpenSky Network', j.time * 1000), keep: 1200 }; } catch { return { status: 502, body: { error: 'The wide-area network did not answer' } }; } }
  const list = PARTS[Number(p)]; if (p === null || !/^\d$/.test(p) || !list) return { status: 400, body: { error: 'Unknown part' } };
  const queue = [...list], raw = []; let good = 0; const work = async () => { for (let c; (c = queue.shift());) { try { raw.push(...clean((await get(`https://api.adsb.lol/v2/lat/${c[0]}/lon/${c[1]}/dist/250`, fetcher, 6000)).ac)); good++; } catch { /* this circle stays quiet */ } } }; await Promise.all([work(), work(), work()]);
  return good ? { status: 200, body: finish(raw, 'adsb.lol', Date.now()), keep: 240 } : { status: 502, body: { error: 'The open flight network did not answer' } };
}

// One flight by callsign (QFA1) or flight number (QF1)
export async function flight(params, fetcher = fetch) {
  const q = (params.get('q') || '').toUpperCase().replace(/[\s-]/g, ''); if (!/^[A-Z0-9]{3,8}$/.test(q)) return { status: 400, body: { error: 'Type a flight number, such as QF1 or BA15' } };
  const t = tables(), tries = []; const two = q.slice(0, 2), rest = q.slice(2); if (/^\d{1,4}[A-Z]?$/.test(rest) && t.iata[two]) tries.push(...t.iata[two].map((c) => c + rest.replace(/^0+(?=.)/, '')).sort((a, b) => !!listed(b) - !!listed(a))); if (/^[A-Z]{3}[0-9]/.test(q) && t.airlines[q.slice(0, 3)]) tries.push(q);
  if (!tries.length) return { status: 404, body: { error: 'That airline is not in the open route table' } };
  let answered = false; for (const cs of tries.slice(0, 3)) for (const base of ['https://api.adsb.lol/v2/callsign/', 'https://api.airplanes.live/v2/callsign/']) { try { const raw = clean((await get(base + cs, fetcher, 5000)).ac); answered = true; if (raw.length) return { status: 200, body: finish(raw.slice(0, 1), base.includes('lol') ? 'adsb.lol' : 'airplanes.live', Date.now()), keep: 20 }; break; } catch { /* next network */ } }
  const cs = tries[0], stops = listed(cs); return { status: 200, body: { flights: [], tried: cs, down: !answered, airline: t.airlines[cs.slice(0, 3)], stops: stops?.map((c) => t.airports[c]) || null }, keep: 20 };
}
export const reply = ({ status, body, keep }) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': status === 200 ? `public, s-maxage=${keep}, stale-while-revalidate=${keep}` : 'no-store' } });
