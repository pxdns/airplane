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

// One step of flight. turn and climb run from -1 to 1. With no input the aircraft flies itself level and straight
export function glide(q, { turn, climb, v, size }, dt) {
  q.bank += (-turn * 1.02 - q.bank) * ease(2.4, dt); q.hd += -Math.sin(q.bank) * .62 * dt;
  let want = climb * .52; const fx = Math.sin(q.hd), fz = -Math.cos(q.hd), gap = size * .3 + 9;
  let floor = -1e9; for (const t of [0, 1, 2, 3.2, 4.6]) { const d = v * t, g = Math.max(World.height(q.x + fx * d, q.z + fz * d), water(q.x + fx * d, q.z + fz * d)) + gap; floor = Math.max(floor, g - Math.max(0, t - .6) * v * .1); }
  if (q.y < floor + 14) want = Math.max(want, clamp((floor + 14 - q.y) / 40, 0, .8)); if (q.y > CEILING - 160) want = Math.min(want, (CEILING - q.y) / 400);
  q.pitch += (want - q.pitch) * ease(2, dt); const c = Math.cos(q.pitch); q.x += fx * v * c * dt; q.z += fz * v * c * dt; q.y += Math.sin(q.pitch) * v * dt; q.odo += v * dt;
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
  return (q, found) => { const r = Math.min(devicePixelRatio || 1, 2), S = canvas.clientWidth * r; if (!S) return; if (canvas.width !== S) canvas.width = canvas.height = S; const span = 5200, k = S / span; c.save(); c.clearRect(0, 0, S, S); c.beginPath(); c.arc(S / 2, S / 2, S / 2, 0, 7); c.clip(); c.imageSmoothingEnabled = true; const size = P * k, ox = S / 2 - (q.x + P / 2) * k, oy = S / 2 - (((q.z % P) + P) % P) * k; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) c.drawImage(land, ox + a * size, oy + b * size, size + 1, size + 1);
    BALLOONS.forEach((b, i) => { const n = near(q, b), d = Math.hypot(n.dx, n.dz), f = Math.min(1, (span / 2 - 260) / d), got = found.has(i); if (got && f < 1) return; c.globalAlpha = f < 1 ? .55 : 1; c.fillStyle = got ? '#ffffff90' : '#ffce57'; c.strokeStyle = '#1a1206'; c.lineWidth = r; c.beginPath(); c.arc(S / 2 + n.dx * f * k, S / 2 + n.dz * f * k, (f < 1 ? 2.4 : 3.6) * r, 0, 7); c.fill(); c.stroke(); }); c.globalAlpha = 1;
    c.translate(S / 2, S / 2); c.rotate(q.hd); c.fillStyle = '#fff'; c.strokeStyle = '#10131c'; c.lineWidth = 1.5 * r; c.beginPath(); c.moveTo(0, -8 * r); c.lineTo(5.5 * r, 6 * r); c.lineTo(0, 3 * r); c.lineTo(-5.5 * r, 6 * r); c.closePath(); c.fill(); c.stroke(); c.restore(); };
}
