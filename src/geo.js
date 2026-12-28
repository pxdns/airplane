// Distances and directions on a sphere, in kilometres and degrees
const K = Math.PI / 180, R = 6371;
export const dist = (a, b, c, d) => { const s = Math.sin((c - a) * K / 2) ** 2 + Math.cos(a * K) * Math.cos(c * K) * Math.sin((d - b) * K / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(s))); };
export const bearing = (a, b, c, d) => (Math.atan2(Math.sin((d - b) * K) * Math.cos(c * K), Math.cos(a * K) * Math.sin(c * K) - Math.sin(a * K) * Math.cos(c * K) * Math.cos((d - b) * K)) / K + 360) % 360;
export const turn = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
export const ahead = (lat, lon, hdg, km) => { const q = km / R, a = lat * K, h = hdg * K, x = Math.asin(Math.sin(a) * Math.cos(q) + Math.cos(a) * Math.sin(q) * Math.cos(h)); return [x / K, ((lon + Math.atan2(Math.sin(h) * Math.sin(q) * Math.cos(a), Math.cos(q) - Math.sin(a) * Math.sin(x)) / K + 540) % 360) - 180]; };

// Aircraft do not broadcast where they are going. Given the airports a callsign is listed with, find the leg that fits
// where the aircraft is and which way it is heading. Returns [from, to, flipped] or null when nothing fits.
export function fit(stops, at, f) {
  let best = null; const legs = []; for (let i = 0; i + 1 < stops.length; i++) legs.push([stops[i], stops[i + 1], 0], [stops[i + 1], stops[i], 1]);
  for (const [from, to, flipped] of legs) { const A = at(from), B = at(to); if (!A || !B || from === to) continue; const total = dist(A[3], A[4], B[3], B[4]), done = dist(A[3], A[4], f.lat, f.lon), left = dist(f.lat, f.lon, B[3], B[4]); if (done + left - total > Math.max(140, total * .13)) continue;
    const near = Math.min(done, left) < 160; let off = left > 30 ? turn(bearing(f.lat, f.lon, B[3], B[4]), f.hdg) : 0; if (near) { if (f.climb > 400) off = done <= left ? 0 : 180; else if (f.climb < -400) off = left <= done ? 0 : 180; } if (off > (flipped ? 45 : 75)) continue;
    const score = off + flipped * 40 + (done + left - total) / 10; if (!best || score < best[3]) best = [from, to, flipped, score]; }
  return best && best.slice(0, 3); }
export const middle = (a, b, c, d) => { const q = dist(a, b, c, d) / 2; return ahead(a, b, bearing(a, b, c, d), q); };
export const hm = (h) => { const m = Math.round(h * 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };
