import test from 'node:test';
import assert from 'node:assert/strict';
import { FLEET, KINDS, TABS, byId, planform } from '../src/fleet.js';

test('every aircraft has a unique id and complete, sane figures', () => {
  assert.equal(new Set(FLEET.map((p) => p.id)).size, FLEET.length);
  for (const p of FLEET) {
    assert.ok(p.name && p.maker && p.eng && KINDS.includes(p.kind), p.id);
    assert.ok(p.L > 5 && p.L < 80 && p.span > 5 && p.span < 82, `${p.id} size`);
    assert.ok(p.year >= 1903 && p.year <= 2026 && p.seats > 0, `${p.id} year or seats`);
    assert.ok(Math.abs(p.kmh * 0.621371 - p.mph) <= Math.max(2, p.mph * 0.01), `${p.id} km/h and mph disagree`);
  }
});
test('every outline is drawable', () => { for (const p of FLEET) assert.doesNotMatch(planform(p), /NaN|undefined/, p.id); });
test('only supersonic, military and legendary types break Mach 1', () => { for (const p of FLEET) if (p.kmh > 1062) assert.ok(['Supersonic', 'Legend', 'Military'].includes(p.kind), p.id); });
test('known order holds', () => assert.ok(byId('conc').kmh > byId('b744').kmh && byId('b744').kmh > byId('dc3').kmh));

test('record breakers and military aircraft are easy to find', () => {
  const tab = (k) => FLEET.filter(TABS.find((t) => t[0] === k)[2]).map((p) => p.id);
  for (const id of ['conc', 'sr71', 'x15', 'f4', 'yf12', 'x1']) assert.ok(tab('rec').includes(id), id);
  for (const id of ['f15', 'mig25', 'xb70', 'b52', 'b2']) assert.ok(tab('mil').includes(id), id);
  for (const [k] of TABS) assert.ok(tab(k).length, k);
});
