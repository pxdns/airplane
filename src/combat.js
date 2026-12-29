// The dogfight: who is fighting, how they fly, guns, missiles and damage. No drawing in here, so whole battles can be tested.
// Everyone flies the same flight model as free flight (flight.js): the player with the stick, the others through pilot() below,
// which only ever moves the same stick, throttle and boost a person would.
import { World } from './world.js';
import { glide, nimble, pace } from './explore.js';
import { byId } from './fleet.js';
import { PLANES, airframe, fly } from './flight.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), W = World.wrap;
export const ROUND = 640, LIFE = 1.5, RACK = 4;
// The old squeezed speeds, kept only for an aircraft with no flight data. Everything in planes.json flies at its own pace() instead
export const dash = (kmh) => clamp(98 * (kmh / 900) ** .2, 62, 132);
export const armour = (size) => 70 + size * 1.7, bite = (size) => 4.2 + size * .055;
export const nose = (q) => { const c = Math.cos(q.pitch); return [Math.sin(q.hd) * c, Math.sin(q.pitch), -Math.cos(q.hd) * c]; };
export const rel = (a, b) => [W(b.x - a.x), b.y - a.y, W(b.z - a.z)];
// Which way it is really going. Under the flight model that is the flight path, a little below the nose in a hard turn
export const vel = (q) => (q.s ? q.s.u : nose(q).map((c) => c * q.v));
const len = (v) => Math.hypot(v[0], v[1], v[2]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (v) => { const l = len(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
// Where to point so that a round fired now meets a moving target
export function lead(q, to) { const r = rel(q, to), u = vel(to); let t = len(r) / (ROUND + q.v), p = r; for (let i = 0; i < 3; i++) { p = [r[0] + u[0] * t, r[1] + u[1] * t, r[2] + u[2] * t]; t = len(p) / (ROUND + q.v); } return p; }
// Flight data for an aircraft, or null for one the model has no numbers for, which keeps the old handling
const frame = (id) => { const d = byId(id); return d && PLANES[id] ? airframe(d) : null; };

// list: [{ id, kmh, size }], the first one is the player. Their side gets every second aircraft after that
export function arena(list, rnd = Math.random) {
  const count = [0, 0], ships = list.map((p, i) => { const team = p.team ?? (i === 0 ? 0 : i % 2), k = count[team]++, side = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 150, a = frame(p.id), v = a ? pace(p.kmh) * .9 : dash(p.kmh); return { ...p, a, team, i, me: i === 0, hp: armour(p.size) * (p.tough || 1), max: armour(p.size) * (p.tough || 1), top: a ? pace(p.kmh) : v, cool: 0, heat: 0, jam: false, kills: 0, hits: 0, turnT: rnd() * 6, hurt: -9, brk: 0, pick: 0, burst: 0, dead: 0, gone: false, tgt: null,
    q: { x: side + (rnd() - .5) * 40, z: team ? -1900 - Math.abs(side) * .5 : Math.abs(side) * .5, y: 720 + (i ? (rnd() - .5) * 160 : 0), hd: team ? Math.PI : 0, bank: 0, pitch: 0, odo: 0, v, aim: 0 } }; });
  return { ships, me: ships[0], shots: [], missiles: [], events: [], t: 0, jump: 0, rack: RACK, load: 0, lock: 0, mark: null, over: null, end: 0, rnd };
}
const foes = (G, s) => G.ships.filter((o) => o.team !== s.team && !o.dead);
export function harm(G, to, by, amount) { if (to.dead) return; to.hp -= amount; to.hurt = G.t; if (by) by.hits++; if (to.hp <= 0) { to.hp = 0; to.dead = .001; if (by) by.kills++; G.events.push({ k: 'down', to, by }); } }
function shoot(G, s, dir, spread) { const q = s.q, d = unit([dir[0] + (G.rnd() - .5) * spread, dir[1] + (G.rnd() - .5) * spread, dir[2] + (G.rnd() - .5) * spread]), n = nose(q), v = ROUND + q.v, side = (s.turn2 = !s.turn2) ? 1 : -1, off = s.size * .13; G.shots.push({ x: q.x + n[0] * s.size * .45 + Math.cos(q.hd) * off * side, y: q.y + n[1] * s.size * .45 - s.size * .02, z: q.z + n[2] * s.size * .45 + Math.sin(q.hd) * off * side, vx: d[0] * v, vy: d[1] * v, vz: d[2] * v, t: 0, by: s }); }

function think(G, s, dt) {
  const q = s.q, all = foes(G, s); s.pick -= dt; if (!s.tgt || s.tgt.dead || s.pick < 0) { s.pick = 2 + G.rnd() * 2; const busy = (o) => G.ships.filter((a) => a !== s && a.tgt === o && !a.dead).length; s.tgt = all.sort((a, b) => len(rel(q, a.q)) * (1 + busy(a) * .55) - len(rel(q, b.q)) * (1 + busy(b) * .55))[0] || null; }
  if (!s.tgt) return { turn: .3, off: .25, pitchTo: clamp((900 - q.y) / 900, -.3, .3), v: s.top, pace: 1, d: 1e9, tv: 0, ahead: false };
  const p = lead(q, s.tgt.q), d = len(p), want = Math.atan2(p[0], -p[2]), off = Math.atan2(Math.sin(want - q.hd), Math.cos(want - q.hd)); let turn = clamp(off * 2.6, -1, 1), pitchTo = clamp(Math.atan2(p[1], Math.hypot(p[0], p[2])), -.8, .8);
  let aim = off; s.brk -= dt; if (d < 110 + s.size + s.tgt.size && s.brk < 0) { s.brk = 2.1; s.way = G.rnd() > .5 ? 1 : -1; } if (s.brk > .3) { turn = s.way; aim = s.way * 1.2; pitchTo = .28; }
  else if (G.t - s.hurt < 1.4) { turn = clamp(turn * .4 + Math.sin(G.t * 1.7 + s.turnT) * .9, -1, 1); aim = aim * .4 + Math.sin(G.t * 1.7 + s.turnT) * .6; pitchTo += .2 * Math.sin(G.t * 1.1 + s.turnT * 2); }
  const cos = dot(unit(p), nose(q)); s.burst -= dt; if (cos > .9925 && d < 720 && s.brk < .3 && s.burst < -.9) s.burst = .7 + G.rnd() * .7; if (s.burst > 0 && cos > .985 && s.cool <= 0) { s.cool = .12; shoot(G, s, [nose(q)[0] * .3 + unit(p)[0] * .7, nose(q)[1] * .3 + unit(p)[1] * .7, nose(q)[2] * .3 + unit(p)[2] * .7], .034); }
  const pace = d > 900 ? 1.12 : d < 260 && Math.abs(off) < .5 ? .86 : 1; return { turn, off: aim, pitchTo, v: s.top * pace, pace, d, tv: s.tgt.q.v, ahead: Math.abs(off) < .6 && s.brk < .3 };
}

// How hard the computer works the stick: roll and pull gains, and the angle inside which it eases them for a steady aim
export const AIM = { roll: 3, pull: 5, fine: .04 };
// The aircraft's own axes, from the angles the game keeps: forward, right and up
export const axes = (q) => { const ch = Math.cos(q.hd), sh = Math.sin(q.hd), cp = Math.cos(q.pitch), sp = Math.sin(q.pitch), cb = Math.cos(q.bank), sb = Math.sin(q.bank), Y = (x, y, z) => [x * ch + z * -sh, y, -x * -sh + z * ch], X = (x, y, z) => Y(x, y * cp - z * sp, y * sp + z * cp); return { f: X(0, 0, -1), r: X(cb, sb, 0), u: X(-sb, cb, 0) }; };
// How steep a bank the dogfight allows: fighters can roll almost on their side to turn level at high g, airliners a little past free flight's limit
export const steep = (a) => a.gmax >= 6 ? 1.45 : Math.max(1.15, Math.min(1.25, .78 + a.n * .34));
// The computer's hands on the same controls the player has. It banks towards where it wants to go and pulls to bring the
// nose round, as a pilot would, and it watches the wing: near the stall, or slow, it eases the pull and keeps the power up.
// So it can be out-turned, made to overshoot, or caught slow after a long climb, like anyone flying the model.
export function pilot(q, a, w, K = AIM) {
  const top = steep(a), hd = q.hd, H = hd + w.off, P = w.pitchTo + clamp((1150 - q.y) / 2600, -.2, .2) * (Math.abs(w.off) > .6 ? 1 : .25);
  const t = [Math.sin(H) * Math.cos(P), Math.sin(P), -Math.cos(H) * Math.cos(P)], { f, r, u } = axes(q), eR = dot(t, r), eU = dot(t, u), off = Math.acos(clamp(dot(t, f), -1, 1));
  // Seen from the cockpit: roll until the aim point sits above the canopy, then pull it down to the gunsight.
  // A small miss below the nose is a push instead, as the aircraft is never flown upside down
  const push = eU < 0 && off < .2, phi = push ? Math.atan2(eR, -eU) : Math.atan2(eR, eU), fine = clamp(off / K.fine, .25, 1);
  let turn = clamp((push ? -phi : phi) * K.roll * fine, -1, 1); if (Math.abs(turn) < .021) turn = turn < 0 ? -.021 : .021; // a centred stick would level the wings
  let climb = clamp(off * K.pull, 0, 1) * (push ? -Math.cos(phi) : Math.max(0, Math.cos(phi)));
  if (Math.abs(q.bank) > top * .98 && turn * q.bank < 0) turn = -.021 * Math.sign(q.bank);
  // Mind the wing and the speed: ease the pull near the stall, and never bleed off so much speed that it hangs in the air
  const vs = a.vs * a.k * 1.12, spare = q.alpha == null ? 1 : (a.as * .8 - q.alpha) / (a.as * .25), keep = (q.v / (a.top * a.k) - .42) / .2;
  if (climb > 0) climb *= clamp(Math.min(spare, keep, (q.v - vs * 1.2) / (vs * .4)), 0, 1);
  if (q.stall) climb = Math.min(climb, -.3);
  // Power: chase hard when far, and when sat behind its target, match speed rather than fly past it
  let thr = 1; if (w.d < 650 && w.ahead) thr = clamp(.55 + (w.tv + 6 - q.v) / 25, 0, 1); if (keep < 1) thr = 1;
  return { turn, climb, thr, boost: w.pace > 1 || keep < .5, bank: top };
}

// input: { turn, climb, thr 0..1, boost, fire, missile }
export function battle(G, input, dt) {
  G.t += dt; G.jump = 0; const me = G.me;
  for (const s of G.ships) {
    if (s.gone) continue; const q = s.q; s.cool -= dt;
    if (s.dead) { s.dead += dt; q.s = null; // out of control now, so it falls by the old rules
      q.pitch += (-.85 - q.pitch) * dt * .9; q.bank += (2.2 + s.i % 3) * dt * (s.i % 2 ? 1 : -1); const n = nose(q); q.x += n[0] * q.v * dt; q.y += n[1] * q.v * dt; q.z += n[2] * q.v * dt; q.v = Math.min(170, q.v + 14 * dt); if (q.y < World.height(q.x, q.z) + 3 || s.dead > 14) { s.gone = true; G.events.push({ k: 'crash', at: { x: q.x, y: q.y, z: q.z }, to: s }); } continue; }
    if (s.me) {
      const far = foes(G, s); if (s.a) G.jump += fly(q, s.a, { turn: input.turn, climb: input.climb, thr: input.thr, boost: !!input.boost, bank: steep(s.a) }, dt);
      else { q.aim = clamp((q.aim ?? 0) + input.climb * 1.05 * nimble(s.size) * dt, -1.05, 1.05); G.jump += glide(q, { turn: input.turn, pitchTo: q.aim, climb: 0, v: s.top * (.62 + .38 * input.thr) * (input.boost ? 1.4 : 1), size: s.size }, dt); if (q.pitch > q.aim + .25) q.aim = q.pitch - .25; }
      const n = nose(q); let best = null, bc = .94; for (const o of far) { const r = rel(q, o.q), c = dot(unit(r), n); if (c > bc && len(r) < 1500) { bc = c; best = o; } } if (best !== G.mark) { G.mark = best; G.lock = 0; } G.lock = best ? Math.min(1, G.lock + dt / .9) : 0; if (G.rack < RACK && (G.load += dt) > 13) { G.load = 0; G.rack++; }
      if (input.missile && !G.held && G.rack > 0 && G.lock >= 1) { G.rack--; G.missiles.push({ x: q.x, y: q.y - s.size * .1, z: q.z, d: n, v: q.v + 40, t: 0, to: best, by: s }); G.events.push({ k: 'launch' }); } G.held = !!input.missile;
      s.heat = Math.max(0, s.heat - dt * .24); if (s.heat > .99) s.jam = true; if (s.heat < .35) s.jam = false; G.firing = !!input.fire && !s.jam;
      // Rounds bend gently towards a good shot, because a thumb on glass is not a gun camera
      for (let k = 0; G.firing && s.cool <= 0 && k < 3; k++) { s.cool += .062; if (s.cool < -.1) s.cool = 0; s.heat += .0235; let dir = n, c0 = .9962; for (const o of far) { const p = lead(q, o.q), c = dot(unit(p), n); if (c > c0 && len(p) < 1000) { c0 = c; const u = unit(p); dir = [n[0] * .2 + u[0] * .8, n[1] * .2 + u[1] * .8, n[2] * .2 + u[2] * .8]; } } shoot(G, s, dir, .009); }
    } else { const w = think(G, s, dt); if (s.a) fly(q, s.a, pilot(q, s.a, w), dt); else glide(q, { ...w, climb: 0, size: s.size }, dt); }
  }
  for (const b of G.shots) { b.t += dt; const step = [b.vx * dt, b.vy * dt, b.vz * dt], l2 = dot(step, step) || 1; for (const o of G.ships) { if (o.team === b.by.team || o.dead) continue; const r = rel(b, o.q); if (Math.abs(r[0]) > 260 || Math.abs(r[2]) > 260) continue; const k = clamp(dot(r, step) / l2, 0, 1), m = Math.hypot(r[0] - step[0] * k, r[1] - step[1] * k, r[2] - step[2] * k); if (m < o.size * .27 + 2.5) { harm(G, o, b.by, bite(b.by.size) * (b.by.me ? 1 : o.me ? .42 : .55)); G.events.push({ k: 'hit', at: { x: b.x + step[0] * k, y: b.y + step[1] * k, z: b.z + step[2] * k }, to: o, by: b.by }); b.t = 99; break; } } b.x += step[0]; b.y += step[1]; b.z += step[2]; if (b.t < 90 && b.y < World.height(b.x, b.z)) { b.t = 99; G.events.push({ k: 'dirt', at: { x: b.x, y: b.y + 1, z: b.z } }); } }
  G.shots = G.shots.filter((b) => b.t < LIFE);
  for (const m of G.missiles) { m.t += dt; m.v = Math.min(330, m.v + 190 * dt); if (m.to && !m.to.gone) { const r = rel(m, m.to.q), d = len(r), n = vel(m.to.q), t = d / m.v, u = unit([r[0] + n[0] * t, r[1] + n[1] * t, r[2] + n[2] * t]), k = clamp(2.6 * dt / Math.max(.001, Math.acos(clamp(dot(u, m.d), -1, 1))), 0, 1); m.d = unit([m.d[0] + (u[0] - m.d[0]) * k, m.d[1] + (u[1] - m.d[1]) * k, m.d[2] + (u[2] - m.d[2]) * k]); if (d < m.to.size * .35 + 8 + m.v * dt) { harm(G, m.to, m.by, 95); G.events.push({ k: 'boom', at: { x: m.x, y: m.y, z: m.z }, to: m.to, by: m.by }); m.t = 99; } } m.x += m.d[0] * m.v * dt; m.y += m.d[1] * m.v * dt; m.z += m.d[2] * m.v * dt; if (m.t < 90 && m.y < World.height(m.x, m.z)) { m.t = 99; G.events.push({ k: 'boom', at: { x: m.x, y: m.y + 3, z: m.z } }); } }
  G.missiles = G.missiles.filter((m) => m.t < 8);
  if (!G.over && (me.dead || !foes(G, me).length)) { G.over = me.dead ? 'lost' : 'won'; G.end = G.t; } const e = G.events; G.events = []; return e;
}
