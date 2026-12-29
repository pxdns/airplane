import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/world.js';
import { FLEET, byId } from '../src/fleet.js';
import { START, CEILING, water, pace, roll, spun } from '../src/explore.js';
import { PLANES, airframe, fly, density, fromAngles, toAngles, STEP } from '../src/flight.js';

const run = (id, i, s, q = { ...START(), y: 1500 }, dt = 1 / 60, f = () => {}) => { const a = airframe(byId(id)); for (let k = 0; k < Math.round(s / dt); k++) { fly(q, a, { turn: 0, climb: 0, thr: 1, boost: false, ...i }, dt); f(q, k); } return q; };

test('every aircraft has flight data, and the figures are sane', () => {
  for (const d of FLEET) {
    const f = PLANES[d.id]; assert.ok(f, d.id); assert.ok(f.mass > .1 && f.wing > 5, d.id); assert.ok((f.thrust > 0) !== (f.power > 0), `${d.id} has thrust or power, not both`);
    const load = f.mass * 1000 * 9.81 / f.wing; assert.ok(load > 50 && load < 12500, `${d.id} wing loading ${load}`);
    if (f.thrust) { const tw = f.thrust * 1000 / (f.mass * 1000 * 9.81); assert.ok(tw > .12 && tw < 2, `${d.id} thrust to weight ${tw}`); }
    const a = airframe(d); assert.ok(Number.isFinite(a.cd0) && a.vs > 0 && a.vs < a.top, d.id);
  }
  assert.equal(Object.keys(PLANES).length, FLEET.length);
});
test('the air thins with height', () => { assert.ok(Math.abs(density(0) - 1.225) < 1e-9); assert.ok(density(11000) < .4 && density(11000) > .35 && density(20000) < .1); });
test('angles survive the trip through a quaternion', () => { for (const [h, p, b] of [[.9, .3, -.5], [-2.5, -.4, 1.1], [3, .05, 0]]) { const o = toAngles(fromAngles(h, p, b)); assert.ok(Math.abs(Math.sin(o.hd - h)) < 1e-9 && Math.abs(o.pitch - p) < 1e-9 && Math.abs(o.bank - b) < 1e-9); } });
test('hands off, it holds its height and heading', () => { for (const id of ['cessna', 'b738', 'b744', 'conc', 'f16', 'atr72']) { const q = run(id, {}, 30); assert.ok(Math.abs(q.y - 1500) < 25, `${id} ${q.y}`); assert.ok(Math.abs(q.hd - START().hd) < .02 && Math.abs(q.bank) < .01, id); } });
test('full throttle settles near the speed the game gives each aircraft', () => { for (const id of ['cessna', 'dc3', 'atr72', 'b738', 'b744', 'conc', 'f16']) { const q = run(id, {}, 60, { ...START(), y: CEILING * .6 }); assert.ok(Math.abs(q.v / pace(byId(id).kmh) - 1) < .06, `${id} ${q.v}`); } });
test('Concorde and a 737 fly differently', () => { const c = run('conc', {}, 30), b = run('b738', {}, 30); assert.ok(c.v > b.v * 1.4); assert.ok(airframe(byId('conc')).vs > airframe(byId('b738')).vs); });
test('it turns the way it is steered and levels off afterwards', () => { const q = run('b738', { turn: 1 }, 4); assert.ok(q.hd > START().hd + .4 && q.bank < -.8); run('b738', {}, 8, q); assert.ok(Math.abs(q.bank) < .02); const l = run('b738', { turn: -1 }, 4); assert.ok(l.hd < START().hd - .4); });
test('the controls bite harder with airspeed', () => { const slow = run('b738', { turn: 1, thr: 0 }, .6, { ...START(), y: 1500, v: 35 }), fast = run('b738', { turn: 1 }, .6, { ...START(), y: 1500, v: 85 }); assert.ok(-fast.bank > -slow.bank * 1.5, `${fast.bank} ${slow.bank}`); });
test('pulled up with the engines idle, it slows down and stalls', () => { let st = false; run('b738', { climb: 1, thr: 0 }, 30, undefined, 1 / 60, (q) => { st ||= q.stall; }); assert.ok(st); let fast = false; run('b738', { climb: 1 }, 2, { ...START(), y: 1500 }, 1 / 60, (q) => { fast ||= q.stall; }); assert.ok(!fast, 'a hard pull at speed is held by the g limit, not the stall'); });
test('a fighter pulls far more g than an airliner', () => { let f = 0, b = 0; run('f16', { climb: 1 }, 1.5, undefined, 1 / 60, (q) => { f = Math.max(f, q.load); }); run('b738', { climb: 1 }, 1.5, undefined, 1 / 60, (q) => { b = Math.max(b, q.load); }); assert.ok(f > 5 && b < 3, `${f} ${b}`); });
test('physics steps the same at any frame rate', () => { const a = run('b738', { turn: .6, climb: .4 }, 6, undefined, 1 / 30), b = run('b738', { turn: .6, climb: .4 }, 6, undefined, 1 / 144); assert.ok(Math.hypot(a.s.p[0] - b.s.p[0], a.s.p[1] - b.s.p[1], a.s.p[2] - b.s.p[2]) < a.v * STEP * 1.5); });
test('it never goes into the ground or a lake, even held in a dive', () => { for (let h = 0; h < 6.3; h += .7) run('f16', { climb: -1, boost: true }, 40, { ...START(), hd: h, y: 300 }, 1 / 60, (q) => assert.ok(q.y > Math.max(World.height(q.x, q.z), water(q.x, q.z)) + 1, `${q.x} ${q.z} ${q.y}`)); });
test('it stays under the ceiling', () => { let top = 0; run('f16', { climb: 1, boost: true }, 60, undefined, 1 / 60, (q) => { top = Math.max(top, q.y); }); assert.ok(top < CEILING + 40); });
test('moving the aircraft from outside starts it afresh there', () => { const q = run('b738', {}, 2); Object.assign(q, { x: 100, y: 900, z: 50, hd: 2, pitch: 0, bank: 0 }); run('b738', {}, STEP, q); assert.ok(Math.abs(q.y - 900) < 3 && Math.abs(q.hd - 2) < .05); });
test('a barrel roll still goes once round', () => { const q = { ...START(), y: 1500 }; roll(q); let most = 0; run('b738', {}, 4, q, 1 / 60, (k) => { most = Math.max(most, Math.abs(spun(k))); }); assert.ok(most > 6); assert.equal(spun(q), 0); });
