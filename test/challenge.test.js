import test from 'node:test';
import assert from 'node:assert/strict';
import { byId } from '../src/fleet.js';
import { toLink, fromLink, rings, burst } from '../src/challenge.js';

const S = { sel: 'sr71', on: ['conc', 'sr71', 'f15'], mode: 'close', route: 'low', time: 'night', dist: 2, call: 'Ace & Co' };
test('a race survives the trip through a link', () => { const r = fromLink(new URL(toLink(S, 'https://x.test/fly', 31.456)).search, byId); assert.deepEqual(r.set, { sel: 'sr71', on: ['sr71', 'conc', 'f15'], mode: 'close', route: 'low', time: 'night', dist: 2 }); assert.deepEqual(r.beat, { time: 31.46, by: 'Ace & Co' }); });
test('bad links are ignored or repaired', () => { assert.equal(fromLink('', byId), null); assert.equal(fromLink('?p=nope', byId), null); const r = fromLink('?p=conc&v=nope.sr71.sr71&m=x&d=99&b=-4&n=<b>', byId); assert.deepEqual(r.set, { sel: 'conc', on: ['conc', 'sr71'], mode: 'close', route: 'sky', time: 'auto', dist: 5 }); assert.equal(r.beat, null); });
test('rings are repeatable, on the course and reachable', () => { for (const d of [2, 5, 25]) for (const size of [6, 30, 80]) { const a = rings(d, size); assert.deepEqual(a, rings(d, size)); assert.ok(a.length >= 4); a.forEach((g, i) => { assert.ok(g.d < d * 1000 - 100); assert.ok(g.r > size * .4); if (i) { const t = (g.d - a[i - 1].d) / 95; assert.ok(Math.abs(g.x - a[i - 1].x) - g.r < 34 * t && Math.abs(g.y - a[i - 1].y) - g.r < 20 * t, `${d} ${size} ${i}`); } }); } });
test('bursts grow with a streak and then fade', () => { assert.equal(burst(0, 3), 1); assert.ok(burst(2, 5) > burst(2, 1)); assert.ok(burst(.1, 1) < burst(2, 1)); });
