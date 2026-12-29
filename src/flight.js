// The flight model for free flight. Every aircraft flies by the same few rules, and planes.json holds
// the numbers that make a Cessna, a 737 and Concorde feel different: mass, wing area, engines and stall angle.
//
// State: position, velocity, a rotation quaternion and throttle.
// Each step: thrust, lift = ½ρV²·S·CL, drag = ½ρV²·S·CD, and gravity.
// The stick asks for a load (angle of attack) and a roll rate. How hard the surfaces bite grows with airspeed,
// so a slow aircraft is heavy on the controls and, pulled too hard, it stalls.
// Physics runs at a fixed 60 steps a second whatever the frame rate, and what is drawn is blended between steps.
//
// The world is squeezed: speeds and distances are about a third of real (see pace() in explore.js).
// Rather than fly a real aircraft across a tiny valley in seconds, each one flies as a scale model would:
// the same weight, thrust and wing, in air made denser by the same squeeze. Its stall speed, top speed and climb
// all shrink together, so it keeps its real character, just smaller and quicker.
// No drawing library needed, so it can be tested on its own.
import data from './planes.json' with { type: 'json' };
import { World } from './world.js';
import { pace, nimble, CEILING, water } from './explore.js';

const P = World.P, G = 9.81, RHO0 = 1.225, D2R = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const STEP = 1 / 60;
export const PLANES = data.planes;

// International Standard Atmosphere, troposphere then the lower stratosphere
export function density(h) { h = clamp(h, 0, 30000); if (h < 11000) { const T = 288.15 - .0065 * h; return RHO0 * (T / 288.15) ** 4.2559; } return .3639 * Math.exp(-(h - 11000) / 6341.6); }

const DELTAS = new Set(['conc', 'tu144', 'vulcan', 'fd2', 'f106', 'b58', 'xb70', 'mig21', 'rafale', 'typhoon', 'f16', 'sr71', 'yf12']);
const BOMBERS = new Set(['b47', 'b52', 'vulcan', 'b58', 'xb70', 'b1', 'tu160', 'b2']);
// Defaults by kind, for what planes.json leaves out
function stallOf(d, f) { if (f.stall) return f.stall; if (DELTAS.has(d.id) || d.layout === 'delta') return 26; if (d.kind === 'Military') return BOMBERS.has(d.id) ? 15 : 22; if (d.kind === 'Jet') return 14; return 16; }
function gOf(d) { if (d.kind === 'Military' || d.id === 'x1' || d.id === 'x15') return BOMBERS.has(d.id) ? 2.5 : d.id === 'me262' || d.id === 'spit' || d.id === 'f86' ? 6 : 7.5; if (d.kind === 'Legend') return d.id === 'wright' ? 2 : 3.8; if (d.kind === 'Supersonic') return 2.5; return d.span < 22 ? 3.4 : 2.5; }

const cache = new Map();
// Everything one aircraft needs, worked out once: its flight data joined to its fleet row
export function airframe(d) {
  let a = cache.get(d.id); if (a) return a; const f = PLANES[d.id]; if (!f) throw new Error(`No flight data for ${d.id}`);
  const S = f.wing, AR = d.span * d.span / S, sweep = (d.sweep || 0) * D2R, top = d.kmh / 3.6, k = pace(d.kmh) / top, size = Math.max(d.L, d.span);
  const mass = f.mass * 1000 * .8; // flying weight: part way between full and empty
  const as = stallOf(d, f) * D2R, a0 = -2 * D2R, cla = 2 * Math.PI * AR / (2 + Math.sqrt(AR * AR + 4)) * Math.max(.75, Math.cos(sweep * .6));
  const e = DELTAS.has(d.id) ? .7 : .8, ki = 1 / (Math.PI * e * AR);
  a = { id: d.id, S, AR, mass, k, top, size, n: nimble(size), as, a0, cla, clmax: cla * (as - a0), ki, prop: !!f.power, rocket: !!f.rocket, power: (f.power || 0) * 1000, thrust: (f.thrust || 0) * 1000, gmax: gOf(d), cd0: .02 };
  a.vs = Math.sqrt(2 * mass * G / (RHO0 * S * a.clmax)); // stall speed at sea level, real m/s
  // Drag is set so that full throttle, level, high in the valley gives the published top speed
  const h = CEILING * .6 / k, rho = density(h), q = .5 * rho * top * top, cl = mass * G / (q * S);
  a.cd0 = clamp(push(a, 1, top, rho) / (q * S) - ki * cl * cl, .003, .3); // the fastest are tuned for air far thinner than the valley's, so theirs comes out very low
  cache.set(d.id, a); return a;
}
// Engine force along the nose, in newtons. f is the share of full power, v the real airspeed
export function push(a, f, v, rho) { const s = rho / RHO0; if (a.rocket) return a.thrust * f; if (a.prop) return Math.min(.8 * a.power / Math.max(v, a.top * .3), 2.4 * a.power / Math.max(1, a.top)) * f * s ** .75; return a.thrust * f * s ** .75; }

// Lift and drag coefficients at angle of attack al (radians). Past the stall the lift falls away and drag climbs
export function coeffs(a, al) {
  const lo = -a.as * .75; let cl;
  if (al > a.as) { const t = Math.min(1, (al - a.as) / (12 * D2R)); cl = a.clmax * (1 - t) + .85 * Math.sin(2 * al) * t; }
  else if (al < lo) { const cm = a.cla * (lo - a.a0), t = Math.min(1, (lo - al) / (12 * D2R)); cl = cm * (1 - t) + .85 * Math.sin(2 * al) * t; }
  else cl = a.cla * (al - a.a0);
  const past = Math.max(0, Math.abs(al) - a.as); return { cl, cd: a.cd0 + a.ki * cl * cl + 1.2 * Math.sin(Math.min(past, 1.2)) ** 2 };
}

// Quaternions as [x, y, z, w]
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qnorm = (q) => { const l = Math.hypot(...q) || 1; return q.map((c) => c / l); };
const turnBy = (x, y, z) => { const t = Math.hypot(x, y, z); if (t < 1e-9) return [0, 0, 0, 1]; const s = Math.sin(t / 2) / t; return [x * s, y * s, z * s, Math.cos(t / 2)]; };
const rot = (q, v) => { const [x, y, z, w] = q, ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2]; return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x]; };
// The same angles the game draws with: heading, pitch and bank, in three.js 'YXZ' order (rotation y is -heading)
export function fromAngles(hd, pitch, bank) { const c1 = Math.cos(pitch / 2), s1 = Math.sin(pitch / 2), c2 = Math.cos(-hd / 2), s2 = Math.sin(-hd / 2), c3 = Math.cos(bank / 2), s3 = Math.sin(bank / 2); return [s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 - s1 * s2 * c3, c1 * c2 * c3 + s1 * s2 * s3]; }
export function toAngles(q) { const [x, y, z, w] = q, m13 = 2 * (x * z + w * y), m23 = 2 * (y * z - w * x), m33 = 1 - 2 * (x * x + y * y), m21 = 2 * (x * y + w * z), m22 = 1 - 2 * (x * x + z * z), m11 = 1 - 2 * (y * y + z * z), m31 = 2 * (x * z - w * y);
  const pitch = Math.asin(clamp(-m23, -1, 1)); if (Math.abs(m23) < .9999999) return { hd: -Math.atan2(m13, m33), pitch, bank: Math.atan2(m21, m22) }; return { hd: -Math.atan2(-m31, m11), pitch, bank: 0 }; }
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

// Set up the flight state from where the game put the aircraft. v is a speed in game units, if it has one
export function board(q, a) { const r = fromAngles(q.hd || 0, q.pitch || 0, q.bank || 0), u = q.v > 5 ? q.v : a.top * a.k * .85; q.s = { p: [q.x, q.y, q.z], u: rot(r, [0, 0, -u]), r, w: [0, 0, 0], thr: 1, acc: 0, was: null, a }; q.s.was = snap(q.s); q._out = [q.x, q.y, q.z]; }
const snap = (s) => ({ p: [...s.p], ...toAngles(s.r) });

// One fixed step. turn and climb run from -1 to 1, thr from 0 to 1, boost is the afterburner or emergency power
// bank, if given, is the steepest the stick may roll to. Free flight leaves it to the aircraft's size; the dogfight lets fighters roll near vertical
function tick(q, a, { turn, climb, thr, boost, bank }, dt) {
  const s = q.s, k = a.k, u = s.u, U = Math.max(.5, Math.hypot(...u)), V = U / k, vh = [u[0] / U, u[1] / U, u[2] / U]; // u and U in game units, V the real airspeed
  const fwd = rot(s.r, [0, 0, -1]), up = rot(s.r, [0, 1, 0]), right = rot(s.r, [1, 0, 0]), ang = toAngles(s.r);
  const h = s.p[1] / k, rho = density(h), qd = .5 * rho * V * V, qS = qd * a.S;
  const al = Math.atan2(-dot(u, up), Math.max(.01, dot(u, fwd))), be = Math.atan2(dot(u, right), Math.hypot(dot(u, fwd), dot(u, up)));
  s.thr += (clamp(thr, 0, 1) - s.thr) * Math.min(1, dt * 1.6); // engines spool up and down

  // What the pilot asks for, with the old helpers kept: pull up before the ground, ease off under the ceiling
  let c = clamp(climb, -1, 1); const sx = Math.sin(ang.hd), sz = -Math.cos(ang.hd), gap = a.size * .3 + 9, dv = U; let floor = -1e9;
  for (const t of [0, 1, 2, 3.2, 4.6]) { const d = dv * t, g = Math.max(World.height(s.p[0] + sx * d, s.p[2] + sz * d), water(s.p[0] + sx * d, s.p[2] + sz * d)) + gap; floor = Math.max(floor, g - Math.max(0, t - .6) * dv * .1); }
  if (s.p[1] < floor + 14) c = Math.max(c, clamp((floor + 14 - s.p[1]) / 40, 0, .8)); if (s.p[1] > CEILING - 160) c = Math.min(c, (CEILING - s.p[1]) / 400);
  const gam = Math.asin(clamp(vh[1], -1, 1)), cb = Math.max(.25, Math.cos(ang.bank));
  // Hands off it holds a level path. The stick asks for more or less load, up to what the airframe is built for
  let n = Math.cos(gam) / cb - U * gam / (2.5 * G); if (c > 0) n += c * (a.gmax - n); else if (c < 0) n += c * (n + 1);
  const hold = Math.abs(climb) < .02 && c === clamp(climb, -1, 1);
  let want = (n * a.mass * G / Math.max(1, qS)) / a.cla + a.a0; want = clamp(want, -a.as * .7, hold ? a.as * .92 : a.as * 1.15);

  // Control surfaces bite harder with airspeed: weak near the stall, firm at speed
  const bite = clamp(qd / (.5 * RHO0 * (1.8 * a.vs) ** 2), .12, 1.35), w = s.w, stalled = al > a.as;
  const top = bank || Math.min(1.25, .78 + a.n * .34), roll = 1.25 * a.n ** 1.6;
  let wantRoll = -clamp(turn, -1, 1) * roll; if (Math.abs(turn) < .02) wantRoll = -ang.bank * 1.4 * a.n; else if (ang.bank * Math.sign(-turn) > top) wantRoll = 0;
  w[2] += (wantRoll * bite - w[2]) * Math.min(1, 6 * a.n * dt);
  // The nose follows the flight path as it curves, and the stick sets how far above it the wing meets the air
  const was = s.vh || vh, ff = cross(was, vh).map((c) => c / dt); s.vh = vh;
  w[0] += (dot(ff, right) + bite * 5 * a.n * (want - al) - (stalled ? 3 * (al - a.as) : 0) - w[0]) * Math.min(1, 7 * Math.sqrt(a.n) * dt);
  w[1] += (dot(ff, up) - bite * 4 * be - w[1]) * Math.min(1, 5 * dt);
  if (stalled) w[2] += (ang.bank >= 0 ? 1 : -1) * 2.2 * Math.min(1, (al - a.as) * 6) * dt; // a wing drops
  s.r = qnorm(qmul(s.r, turnBy(w[0] * dt, w[1] * dt, w[2] * dt)));

  // Forces, in newtons
  const { cl, cd } = coeffs(a, al), lift = unit(cross(right, vh)), T = push(a, (.1 + .9 * s.thr) * (boost ? 1.8 : 1), V, rho);
  const F = [0, -a.mass * G, 0], side = -qS * .6 * Math.sin(be);
  for (let i = 0; i < 3; i++) F[i] += lift[i] * qS * cl - vh[i] * qS * (cd + .5 * be * be) + right[i] * side + fwd[i] * T;
  for (let i = 0; i < 3; i++) u[i] += F[i] / a.mass * dt;

  // Move, in the squeezed world
  for (let i = 0; i < 3; i++) s.p[i] += u[i] * dt;
  const land = Math.max(World.height(s.p[0], s.p[2]), water(s.p[0], s.p[2])), hard = land + gap * .7;
  if (s.p[1] < hard) { s.p[1] += (hard - s.p[1]) * Math.min(1, dt * 9); if (u[1] < 0) u[1] *= .5; } s.p[1] = Math.max(s.p[1], land + gap * .3);
  if (s.p[1] > CEILING + 30) { s.p[1] = CEILING + 30; if (u[1] > 0) u[1] = 0; }
  let jump = 0; if (s.p[0] > P / 2) jump = -P; else if (s.p[0] < -P / 2) jump = P; s.p[0] += jump; if (jump && s.was) s.was.p[0] += jump;
  q.stall = stalled; q.alpha = al; q.load = dot(F.map((f, i) => f + a.mass * G * (i === 1 ? 1 : 0)), up) / (a.mass * G); q.kmh = V * 3.6;
  return jump;
}

// What the game calls each frame. a is airframe(plane). The physics steps at 60 a second; what is drawn sits between the last two steps
export function fly(q, a, input, dt) {
  if (!q.s || q.s.a !== a || !q._out || Math.abs(q._out[0] - q.x) > .01 || Math.abs(q._out[1] - q.y) > .01 || Math.abs(q._out[2] - q.z) > .01) board(q, a);
  const s = q.s; let jump = 0; s.acc += Math.min(dt, .25);
  while (s.acc >= STEP) { s.acc -= STEP; s.was = snap(s); jump += tick(q, a, input, STEP); }
  const f = s.acc / STEP, now = toAngles(s.r), mix = (x, y) => x + Math.atan2(Math.sin(y - x), Math.cos(y - x)) * f, hd0 = q.hd || 0;
  q.x = s.was.p[0] + (s.p[0] - s.was.p[0]) * f; q.y = s.was.p[1] + (s.p[1] - s.was.p[1]) * f; q.z = s.was.p[2] + (s.p[2] - s.was.p[2]) * f;
  const hd = mix(s.was.hd, now.hd); q.hd = hd0 + Math.atan2(Math.sin(hd - hd0), Math.cos(hd - hd0)); // kept continuous, so the camera never spins round
  q.pitch = s.was.pitch + (now.pitch - s.was.pitch) * f; q.bank = mix(s.was.bank, now.bank);
  q.v = Math.hypot(...s.u); q.odo = (q.odo || 0) + q.v * dt; q._out = [q.x, q.y, q.z];
  if (q.spin > 0) q.spin = Math.max(0, q.spin - dt / (1.5 / a.n));
  return jump;
}
