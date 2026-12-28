import test from 'node:test';
import assert from 'node:assert/strict';
import { FLEET, KINDS, byId, planform } from '../src/fleet.js';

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
test('only supersonic types and legends break Mach 1', () => { for (const p of FLEET) if (p.kmh > 1062) assert.ok(['Supersonic', 'Legend'].includes(p.kind), p.id); });
test('known order holds', () => assert.ok(byId('conc').kmh > byId('b744').kmh && byId('b744').kmh > byId('dc3').kmh));
