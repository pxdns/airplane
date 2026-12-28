// Rebuilds api/_data from the CC0 Virtual Radar Server standing data.
// Usage: git clone --depth 1 https://github.com/vradarserver/standing-data && node scripts/build-data.mjs ./standing-data
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';

const root = process.argv[2]; if (!root) throw new Error('Give the path to standing-data');
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.csv') ? [p] : []; });
const csv = (p) => { const rows = []; for (const line of readFileSync(p, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) { if (!line) continue; const c = []; let s = '', q = false; for (const ch of line) { if (ch === '"') q = !q; else if (ch === ',' && !q) { c.push(s); s = ''; } else s += ch; } c.push(s); rows.push(c); } const h = rows.shift(); return rows.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i] ?? '']))); };
const airports = {}; for (const f of walk(join(root, 'airports'))) for (const a of csv(f)) if (a.IATA && a.Latitude) airports[a.ICAO || a.Code] = [a.IATA, a.Location || a.Name, a.CountryISO2, +(+a.Latitude).toFixed(3), +(+a.Longitude).toFixed(3)];
const airlines = {}, iata = {}; for (const f of walk(join(root, 'airlines'))) for (const a of csv(f)) if (/^[A-Z]{3}$/.test(a.ICAO)) { airlines[a.ICAO] = a.Name; if (/^[A-Z0-9]{2}$/.test(a.IATA)) (iata[a.IATA] ||= []).push(a.ICAO); }
const by = {}, used = new Set(); let n = 0; for (const f of walk(join(root, 'routes'))) for (const r of csv(f)) { const m = r.Callsign.match(/^([A-Z]{3})([0-9A-Z]{1,5})$/), s = r.AirportCodes.split('-'); if (!m || s.length < 2 || s.some((c) => !airports[c])) continue; (by[m[1]] ||= []).push(m[2] + '=' + s.join('-')); s.forEach((c) => used.add(c)); n++; }
for (const k in airports) if (!used.has(k)) delete airports[k]; for (const k in airlines) if (!by[k]) delete airlines[k]; for (const k in iata) { iata[k] = iata[k].filter((c) => by[c]); if (!iata[k].length) delete iata[k]; }
const out = JSON.stringify({ airports, airlines, iata, routes: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v.sort().join(',')])) });
const z = brotliCompressSync(out, { params: { [constants.BROTLI_PARAM_QUALITY]: 10, [constants.BROTLI_PARAM_LGWIN]: 24 } }); writeFileSync(new URL('../api/_data/routes.json.br', import.meta.url), z);
console.log(`${n} routes, ${used.size} airports, ${Object.keys(airlines).length} airlines, ${(out.length / 1e6).toFixed(1)} MB to ${(z.length / 1e6).toFixed(2)} MB`);
