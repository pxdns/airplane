import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/world.js';
import { START, BALLOONS, glide, pace, water, CEILING } from '../src/explore.js';

const run = (q, i, s, f = () => {}) => { for (let k = 0; k < s * 60; k++) { glide(q, { turn: 0, climb: 0, v: 120, size: 32, ...i }, 1 / 60); f(q, k); } return q; };
test('hands off, the aircraft holds its height and heading exactly', () => { const q = { ...START(), y: 1500 }; run(q, {}, 20); assert.ok(Math.abs(q.y - 1500) < .01); assert.equal(q.hd, START().hd); assert.ok(Math.abs(q.bank) < 1e-6); });
test('it turns the way it is steered and levels off afterwards', () => { const q = { ...START(), y: 1500 }; run(q, { turn: 1 }, 3); assert.ok(q.hd > START().hd + .8 && q.bank < -.8); run(q, {}, 4); assert.ok(Math.abs(q.bank) < .01); });
test('it never goes into the ground or a lake, even held in a dive', () => { for (let h = 0; h < 6.3; h += .35) run({ ...START(), hd: h, y: 300 }, { climb: -1, v: 175 }, 60, (q) => assert.ok(q.y > Math.max(World.height(q.x, q.z), water(q.x, q.z)) + 1, `${q.x} ${q.z} ${q.y}`)); });
test('it stays under the ceiling', () => { const q = run(START(), { climb: 1 }, 90); assert.ok(q.y < CEILING + 40 && q.y > 2000); });
test('the land joins up with itself', () => { for (let z = 0; z < 8192; z += 211) assert.ok(Math.abs(World.height(4095.99, z) - World.height(-4096.01, z)) < .01); for (let x = -4000; x < 4000; x += 211) assert.ok(Math.abs(World.height(x, 0) - World.height(x, 8192)) < 1e-6); });
test('lakes hold their water', () => { for (const [x, z, r, y] of World.LAKES) for (let a = 0; a < 6.283; a += .02) assert.ok(World.height(x + Math.cos(a) * (r + 168), z + Math.sin(a) * (r + 168)) > y); });
test('balloons float clear of the ground, and faster aircraft are faster', () => { assert.equal(BALLOONS.length, 12); for (const b of BALLOONS) assert.ok(b.y > World.height(b.x, b.z) + 40); assert.ok(pace(3530) > pace(900) && pace(900) > pace(50)); });
