// The dogfight: who is fighting, how they fly, guns, missiles and damage. No drawing in here, so whole battles can be tested.
import { World } from './world.js';
import { glide, nimble } from './explore.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), W = World.wrap;
export const ROUND = 640, LIFE = 1.5, RACK = 4;
// Speeds are pulled close together so a jumbo can stay in the same fight as a Phantom. Size still decides who turns tighter
export const dash = (kmh) => clamp(98 * (kmh / 900) ** .2, 62, 132);
export const armour = (size) => 70 + size * 1.7, bite = (size) => 4.2 + size * .055;
export const nose = (q) => { const c = Math.cos(q.pitch); return [Math.sin(q.hd) * c, Math.sin(q.pitch), -Math.cos(q.hd) * c]; };
export const rel = (a, b) => [W(b.x - a.x), b.y - a.y, W(b.z - a.z)];
const len = (v) => Math.hypot(v[0], v[1], v[2]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (v) => { const l = len(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
// Where to point so that a round fired now meets a moving target
export function lead(q, to) { const r = rel(q, to), n = nose(to); let t = len(r) / (ROUND + q.v), p = r; for (let i = 0; i < 3; i++) { p = [r[0] + n[0] * to.v * t, r[1] + n[1] * to.v * t, r[2] + n[2] * to.v * t]; t = len(p) / (ROUND + q.v); } return p; }

// list: [{ id, kmh, size }], the first one is the player. Their side gets every second aircraft after that
export function arena(list, rnd = Math.random) {
  const count = [0, 0], ships = list.map((p, i) => { const team = p.team ?? (i === 0 ? 0 : i % 2), k = count[team]++, side = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 150, v = dash(p.kmh); return { ...p, team, i, me: i === 0, hp: armour(p.size) * (p.tough || 1), max: armour(p.size) * (p.tough || 1), top: v, cool: 0, heat: 0, jam: false, kills: 0, hits: 0, turnT: rnd() * 6, hurt: -9, brk: 0, pick: 0, burst: 0, dead: 0, gone: false, tgt: null,
    q: { x: side + (rnd() - .5) * 40, z: team ? -1900 - Math.abs(side) * .5 : Math.abs(side) * .5, y: 720 + (i ? (rnd() - .5) * 160 : 0), hd: team ? Math.PI : 0, bank: 0, pitch: 0, odo: 0, v, aim: 0 } }; });
  return { ships, me: ships[0], shots: [], missiles: [], events: [], t: 0, jump: 0, rack: RACK, load: 0, lock: 0, mark: null, over: null, end: 0, rnd };
}
const foes = (G, s) => G.ships.filter((o) => o.team !== s.team && !o.dead);
export function harm(G, to, by, amount) { if (to.dead) return; to.hp -= amount; to.hurt = G.t; if (by) by.hits++; if (to.hp <= 0) { to.hp = 0; to.dead = .001; if (by) by.kills++; G.events.push({ k: 'down', to, by }); } }
function shoot(G, s, dir, spread) { const q = s.q, d = unit([dir[0] + (G.rnd() - .5) * spread, dir[1] + (G.rnd() - .5) * spread, dir[2] + (G.rnd() - .5) * spread]), n = nose(q), v = ROUND + q.v, side = (s.turn2 = !s.turn2) ? 1 : -1, off = s.size * .13; G.shots.push({ x: q.x + n[0] * s.size * .45 + Math.cos(q.hd) * off * side, y: q.y + n[1] * s.size * .45 - s.size * .02, z: q.z + n[2] * s.size * .45 + Math.sin(q.hd) * off * side, vx: d[0] * v, vy: d[1] * v, vz: d[2] * v, t: 0, by: s }); }

function think(G, s, dt) {
  const q = s.q, all = foes(G, s); s.pick -= dt; if (!s.tgt || s.tgt.dead || s.pick < 0) { s.pick = 2 + G.rnd() * 2; const busy = (o) => G.ships.filter((a) => a !== s && a.tgt === o && !a.dead).length; s.tgt = all.sort((a, b) => len(rel(q, a.q)) * (1 + busy(a) * .55) - len(rel(q, b.q)) * (1 + busy(b) * .55))[0] || null; }
  if (!s.tgt) return { turn: .3, pitchTo: clamp((900 - q.y) / 900, -.3, .3), v: s.top };
  const p = lead(q, s.tgt.q), d = len(p), want = Math.atan2(p[0], -p[2]), off = Math.atan2(Math.sin(want - q.hd), Math.cos(want - q.hd)); let turn = clamp(off * 2.6, -1, 1), pitchTo = clamp(Math.atan2(p[1], Math.hypot(p[0], p[2])), -.8, .8);
  s.brk -= dt; if (d < 110 + s.size + s.tgt.size && s.brk < 0) { s.brk = 2.1; s.way = G.rnd() > .5 ? 1 : -1; } if (s.brk > .3) { turn = s.way; pitchTo = .28; }
  else if (G.t - s.hurt < 1.4) { turn = clamp(turn * .4 + Math.sin(G.t * 1.7 + s.turnT) * .9, -1, 1); pitchTo += .2 * Math.sin(G.t * 1.1 + s.turnT * 2); }
  const cos = dot(unit(p), nose(q)); s.burst -= dt; if (cos > .9925 && d < 720 && s.brk < .3 && s.burst < -.9) s.burst = .7 + G.rnd() * .7; if (s.burst > 0 && cos > .985 && s.cool <= 0) { s.cool = .12; shoot(G, s, [nose(q)[0] * .3 + unit(p)[0] * .7, nose(q)[1] * .3 + unit(p)[1] * .7, nose(q)[2] * .3 + unit(p)[2] * .7], .034); }
  return { turn, pitchTo, v: s.top * (d > 900 ? 1.12 : d < 260 && Math.abs(off) < .5 ? .86 : 1) };
}

// input: { turn, climb, thr 0..1, boost, fire, missile }
export function battle(G, input, dt) {
  G.t += dt; G.jump = 0; const me = G.me;
  for (const s of G.ships) {
    if (s.gone) continue; const q = s.q; s.cool -= dt;
    if (s.dead) { s.dead += dt; q.pitch += (-.85 - q.pitch) * dt * .9; q.bank += (2.2 + s.i % 3) * dt * (s.i % 2 ? 1 : -1); const n = nose(q); q.x += n[0] * q.v * dt; q.y += n[1] * q.v * dt; q.z += n[2] * q.v * dt; q.v = Math.min(170, q.v + 14 * dt); if (q.y < World.height(q.x, q.z) + 3 || s.dead > 14) { s.gone = true; G.events.push({ k: 'crash', at: { x: q.x, y: q.y, z: q.z }, to: s }); } continue; }
    if (s.me) {
      const far = foes(G, s); q.aim = clamp((q.aim ?? 0) + input.climb * 1.05 * nimble(s.size) * dt, -1.05, 1.05); G.jump += glide(q, { turn: input.turn, pitchTo: q.aim, climb: 0, v: s.top * (.62 + .38 * input.thr) * (input.boost ? 1.4 : 1), size: s.size }, dt); if (q.pitch > q.aim + .25) q.aim = q.pitch - .25;
      const n = nose(q); let best = null, bc = .94; for (const o of far) { const r = rel(q, o.q), c = dot(unit(r), n); if (c > bc && len(r) < 1500) { bc = c; best = o; } } if (best !== G.mark) { G.mark = best; G.lock = 0; } G.lock = best ? Math.min(1, G.lock + dt / .9) : 0; if (G.rack < RACK && (G.load += dt) > 13) { G.load = 0; G.rack++; }
      if (input.missile && !G.held && G.rack > 0 && G.lock >= 1) { G.rack--; G.missiles.push({ x: q.x, y: q.y - s.size * .1, z: q.z, d: n, v: q.v + 40, t: 0, to: best, by: s }); G.events.push({ k: 'launch' }); } G.held = !!input.missile;
      s.heat = Math.max(0, s.heat - dt * .24); if (s.heat > .99) s.jam = true; if (s.heat < .35) s.jam = false; G.firing = !!input.fire && !s.jam;
      // Rounds bend gently towards a good shot, because a thumb on glass is not a gun camera
      for (let k = 0; G.firing && s.cool <= 0 && k < 3; k++) { s.cool += .062; if (s.cool < -.1) s.cool = 0; s.heat += .0235; let dir = n, c0 = .9962; for (const o of far) { const p = lead(q, o.q), c = dot(unit(p), n); if (c > c0 && len(p) < 1000) { c0 = c; const u = unit(p); dir = [n[0] * .2 + u[0] * .8, n[1] * .2 + u[1] * .8, n[2] * .2 + u[2] * .8]; } } shoot(G, s, dir, .009); }
    } else { const a = think(G, s, dt); glide(q, { ...a, climb: 0, size: s.size }, dt); }
  }
  for (const b of G.shots) { b.t += dt; const step = [b.vx * dt, b.vy * dt, b.vz * dt], l2 = dot(step, step) || 1; for (const o of G.ships) { if (o.team === b.by.team || o.dead) continue; const r = rel(b, o.q); if (Math.abs(r[0]) > 260 || Math.abs(r[2]) > 260) continue; const k = clamp(dot(r, step) / l2, 0, 1), m = Math.hypot(r[0] - step[0] * k, r[1] - step[1] * k, r[2] - step[2] * k); if (m < o.size * .27 + 2.5) { harm(G, o, b.by, bite(b.by.size) * (b.by.me ? 1 : o.me ? .42 : .55)); G.events.push({ k: 'hit', at: { x: b.x + step[0] * k, y: b.y + step[1] * k, z: b.z + step[2] * k }, to: o, by: b.by }); b.t = 99; break; } } b.x += step[0]; b.y += step[1]; b.z += step[2]; if (b.t < 90 && b.y < World.height(b.x, b.z)) { b.t = 99; G.events.push({ k: 'dirt', at: { x: b.x, y: b.y + 1, z: b.z } }); } }
  G.shots = G.shots.filter((b) => b.t < LIFE);
  for (const m of G.missiles) { m.t += dt; m.v = Math.min(330, m.v + 190 * dt); if (m.to && !m.to.gone) { const r = rel(m, m.to.q), d = len(r), n = nose(m.to.q), t = d / m.v, u = unit([r[0] + n[0] * m.to.q.v * t, r[1] + n[1] * m.to.q.v * t, r[2] + n[2] * m.to.q.v * t]), k = clamp(2.6 * dt / Math.max(.001, Math.acos(clamp(dot(u, m.d), -1, 1))), 0, 1); m.d = unit([m.d[0] + (u[0] - m.d[0]) * k, m.d[1] + (u[1] - m.d[1]) * k, m.d[2] + (u[2] - m.d[2]) * k]); if (d < m.to.size * .35 + 8 + m.v * dt) { harm(G, m.to, m.by, 95); G.events.push({ k: 'boom', at: { x: m.x, y: m.y, z: m.z }, to: m.to, by: m.by }); m.t = 99; } } m.x += m.d[0] * m.v * dt; m.y += m.d[1] * m.v * dt; m.z += m.d[2] * m.v * dt; if (m.t < 90 && m.y < World.height(m.x, m.z)) { m.t = 99; G.events.push({ k: 'boom', at: { x: m.x, y: m.y + 3, z: m.z } }); } }
  G.missiles = G.missiles.filter((m) => m.t < 8);
  if (!G.over && (me.dead || !foes(G, me).length)) { G.over = me.dead ? 'lost' : 'won'; G.end = G.t; } const e = G.events; G.events = []; return e;
}
