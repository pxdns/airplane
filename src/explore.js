// Free flight: how the aircraft handles, what there is to find, and the map. No drawing library needed, so it can be tested on its own.
import { World } from './world.js';
const P = World.P, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (rate, dt) => 1 - Math.exp(-rate * dt);
export const CEILING = 2700;
// Real speeds would cross the whole map in seconds, so they are squeezed but kept in order
export const pace = (kmh) => clamp(62 * Math.sqrt(kmh / 500), 26, 175);
export const START = () => ({ x: 0, z: 0, y: 150, hd: .9, bank: 0, pitch: 0, odo: 0 });

// Twelve balloons, always in the same places
export const BALLOONS = (() => { let s = 4211; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, out = []; r(); while (out.length < 12) { const x = (r() - .5) * P * .94, z = r() * P; if (out.some((b) => Math.hypot(World.wrap(b.x - x), World.wrap(b.z - z)) < 1500)) continue; out.push({ x, z, y: Math.max(World.height(x, z), 60) + 70 + r() * 170, hue: out.length }); } return out; })();
export const REACH = 60;

// How quickly an aircraft answers the stick: a fighter flicks over, a jumbo leans in
export const nimble = (size) => clamp(Math.sqrt(26 / size), .55, 1.45);
export function roll(q) { if (!(q.spin > 0)) { q.spin = 1; q.way = q.bank > .05 ? 1 : -1; } }
// The angle to draw a barrel roll at, on top of the bank
export const spun = (q) => { if (!(q.spin > 0)) return 0; const t = 1 - q.spin; return q.way * Math.PI * 2 * t * t * (3 - 2 * t); };

// One step of flight. turn and climb run from -1 to 1, v is the speed the engines are asking for.
// The aircraft has weight: it takes time to roll, gains speed downhill, loses it climbing and in hard turns, and flies itself level when left alone
export function glide(q, { turn, climb, v, size, pitchTo }, dt) {
  const n = nimble(size), top = Math.min(1.25, .78 + n * .34); q.v ??= v; q.dr ??= 0; q.dp ??= 0;
  q.dr += ((-turn * top - q.bank) * 9 * n - q.dr * 5.4 * Math.sqrt(n)) * dt; q.bank += q.dr * dt;
  q.hd += -Math.sin(q.bank) * .60 * n * clamp(130 / Math.max(60, q.v), .75, 1.25) * dt; if (q.spin > 0) q.spin = Math.max(0, q.spin - dt / (1.5 / n));
  let want = pitchTo ?? climb * .62; const fx = Math.sin(q.hd), fz = -Math.cos(q.hd), gap = size * .3 + 9;
  let floor = -1e9; for (const t of [0, 1, 2, 3.2, 4.6]) { const d = q.v * t, g = Math.max(World.height(q.x + fx * d, q.z + fz * d), water(q.x + fx * d, q.z + fz * d)) + gap; floor = Math.max(floor, g - Math.max(0, t - .6) * q.v * .1); }
  if (q.y < floor + 14) want = Math.max(want, clamp((floor + 14 - q.y) / 40, 0, .8)); if (q.y > CEILING - 160) want = Math.min(want, (CEILING - q.y) / 400);
  q.dp += ((want - q.pitch) * 7 - q.dp * 4.9) * dt; q.pitch += q.dp * dt; const c = Math.cos(q.pitch), up = Math.sin(q.pitch), b = Math.sin(q.bank);
  q.v = Math.max(18, q.v + (v * (1 - .13 * b * b) - q.v) * ease(.75, dt) - up * 34 * Math.min(1, v / 90) * dt);
  q.x += fx * q.v * c * dt; q.z += fz * q.v * c * dt; q.y += up * q.v * dt; q.odo += q.v * dt;
  const land = Math.max(World.height(q.x, q.z), water(q.x, q.z)), hard = land + gap * .7; if (q.y < hard) q.y += (hard - q.y) * ease(9, dt); q.y = Math.max(q.y, land + gap * .3);
  let jump = 0; if (q.x > P / 2) jump = -P; else if (q.x < -P / 2) jump = P; q.x += jump; return jump; // the land repeats, so this is never seen
}
export function water(x, z) { for (const L of World.LAKES) if (Math.hypot(World.wrap(x - L[0]), World.wrap(z - L[1])) < L[2] + 160) return L[3]; return -99; }
export const near = (q, b) => { const dx = World.wrap(b.x - q.x), dz = World.wrap(b.z - q.z); return { dx, dz, d: Math.hypot(dx, dz, b.y - q.y) }; };

// The map: the land from above, shaded from the north-west, kept centred on the aircraft
export function chart(canvas) {
  const N = 192, land = document.createElement('canvas'); land.width = land.height = N; const g = land.getContext('2d'), im = g.createImageData(N, N), st = P / N;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i * st - P / 2, z = j * st, h = World.height(x, z), w = water(x, z), l = clamp(.78 + (h - World.height(x - st, z - st)) * .006, .45, 1.3), k = (j * N + i) * 4, hill = clamp((h - 10) / 320, 0, 1), c = h < w ? [58, 124, 160] : Math.abs(x) < 560 ? [142, 138, 92] : [98 + hill * 92, 112 + hill * 66, 70 + hill * 78]; for (let a = 0; a < 3; a++) im.data[k + a] = c[a] * (h < w ? 1 : l); im.data[k + 3] = 255; }
  g.putImageData(im, 0, 0); const c = canvas.getContext('2d');
  return (q, found, blips, o = {}) => { const r = Math.min(devicePixelRatio || 1, 2), S = canvas.clientWidth * r; if (!S) return; if (canvas.width !== S) canvas.width = canvas.height = S; const big = canvas.classList.contains('big'), span = big ? P : o.near || 5200, k = S / span; c.save(); c.clearRect(0, 0, S, S); c.beginPath(); big ? c.rect(0, 0, S, S) : c.arc(S / 2, S / 2, S / 2, 0, 7); c.clip(); c.imageSmoothingEnabled = true; const size = P * k, ox = S / 2 - (q.x + P / 2) * k, oy = S / 2 - (((q.z % P) + P) % P) * k; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) c.drawImage(land, ox + a * size, oy + b * size, size + 1, size + 1);
    if (o.walls && o.at[0] < 400) { c.fillStyle = '#5b5c50'; c.fillRect(S / 2 + (World.wrap(o.at[0] - q.x) - 80) * k, S / 2 + (World.wrap(o.at[1] - q.z) - 405) * k, 36 * k, 810 * k); c.fillStyle = "#e9e2d2"; for (const w of o.walls) { const x = S / 2 + (World.wrap(o.at[0] + w.x - q.x)) * k, y = S / 2 + (World.wrap(o.at[1] + w.z - q.z)) * k; if (w.r) { c.beginPath(); c.arc(x, y, w.r * k, 0, 7); c.fill(); } else c.fillRect(x - w.w * k, y - w.d * k, w.w * 2 * k, w.d * 2 * k); } }
    for (const p of o.places || []) { const n = near(q, { ...p, y: q.y }), d = Math.hypot(n.dx, n.dz) || 1, f = Math.min(1, big ? 1 : (span / 2 - span * .06) / d), x = S / 2 + n.dx * f * k, y = S / 2 + n.dz * f * k, z = (big ? 7 : 4.5) * r; c.fillStyle = p.locked ? '#c9ccd0' : '#fff'; c.strokeStyle = p.on ? '#ffce57' : '#10131c'; c.lineWidth = (p.on ? 3 : 1.5) * r; c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillRect(-z / 2, -z / 2, z, z); c.strokeRect(-z / 2, -z / 2, z, z); c.restore(); if (big) { const t = p.locked ? p.name + ', locked' : p.name; c.font = `600 ${13 * r}px system-ui,sans-serif`; c.textAlign = x > S * .7 ? 'right' : x < S * .3 ? 'left' : 'center'; c.lineWidth = 4 * r; c.strokeStyle = '#10131cd0'; c.strokeText(t, x, y - 11 * r); c.fillText(t, x, y - 11 * r); } }
    if (blips) for (const b of blips) { const n = near(q, { ...b.q }), d = Math.hypot(n.dx, n.dz), f = Math.min(1, (span / 2 - 260) / d); c.fillStyle = b.team === 2 ? '#ffce57' : b.team ? '#ff5a45' : '#6cc4ff'; c.strokeStyle = '#10131c'; c.lineWidth = r; c.beginPath(); c.arc(S / 2 + n.dx * f * k, S / 2 + n.dz * f * k, 3.6 * r, 0, 7); c.fill(); c.stroke(); } else BALLOONS.forEach((b, i) => { const n = near(q, b), d = Math.hypot(n.dx, n.dz), f = Math.min(1, (span / 2 - 260) / d), got = found.has(i); if (got && f < 1) return; c.globalAlpha = f < 1 ? .55 : 1; c.fillStyle = got ? '#ffffff90' : '#ffce57'; c.strokeStyle = '#1a1206'; c.lineWidth = r; c.beginPath(); c.arc(S / 2 + n.dx * f * k, S / 2 + n.dz * f * k, (f < 1 ? 2.4 : 3.6) * r, 0, 7); c.fill(); c.stroke(); }); c.globalAlpha = 1;
    c.translate(S / 2, S / 2); c.rotate(q.hd); c.fillStyle = '#fff'; c.strokeStyle = '#10131c'; c.lineWidth = 1.5 * r; c.beginPath(); c.moveTo(0, -8 * r); c.lineTo(5.5 * r, 6 * r); c.lineTo(0, 3 * r); c.lineTo(-5.5 * r, 6 * r); c.closePath(); c.fill(); c.stroke(); c.restore(); };
}
