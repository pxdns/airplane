// A race as a link: who flies, against whom, on what terms, and optionally the time to beat
const PICK = { m: ['close', 'hand', 'true', 'explore', 'fight', 'story'], r: ['sky', 'low'], t: ['auto', 'night', 'sunset', 'day'], d: [2, 5, 25] };
export function toLink(S, base, time) { const q = new URLSearchParams({ p: S.sel, v: S.on.filter((i) => i !== S.sel).join('.'), m: S.mode, r: S.route, t: S.time, d: S.dist }); if (time > 0) { q.set('b', time.toFixed(2)); q.set('n', S.call); } return `${base}?${q}`; }
// Links come from strangers, so every part is checked against what the site offers
export function fromLink(search, known) { const q = new URLSearchParams(search), sel = q.get('p'); if (!sel || !known(sel)) return null; const one = (k) => PICK[k].find((v) => String(v) === q.get(k)) ?? PICK[k][k === 'd' ? 1 : 0], on = [...new Set([sel, ...(q.get('v') || '').split('.').filter(known)])].slice(0, 10), b = +q.get('b');
  return { set: { sel, on, mode: one('m'), route: one('r'), time: one('t'), dist: one('d') }, beat: b > 1 && b < 86400 ? { time: b, by: (q.get('n') || 'Someone').replace(/\s+/g, ' ').trim().slice(0, 18) || 'Someone' } : null }; }
// Where the rings hang. The same race always has the same rings, so a time can be compared
export function rings(dist, size) { const D = dist * 1000, r = size * .4 + 8, n = Math.floor((D - 550) / 330) + 1, out = []; let s = dist * 7919 + 17; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; rnd(); let x = 0, y = 12; for (let i = 0; i < n; i++) { const nx = (rnd() * 2 - 1) * 96; const to = Math.abs(nx - x) < 40 ? -nx : nx; x += Math.max(-98, Math.min(98, to - x)); y = rnd() * 34; out.push({ d: 400 + i * 330, x, y, r }); } return out; }
// Speed gained from rings: each adds 2.8 seconds of burst, stronger the more you take in a row
export const burst = (left, row) => (left > 0 ? 1 + Math.min(1, left / .7) * (.16 + .02 * Math.min(5, Math.max(0, row - 1))) : 1);
