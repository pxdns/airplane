import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { FLEET, byId } from '../src/fleet.js';
import { FAMILIES, family } from '../src/sound.js';

test('every aircraft has recordings, and every recording is credited', () => {
  const credits = readFileSync('public/sounds/CREDITS.md', 'utf8'), used = new Set(['wind', 'crickets', 'sonic-boom', 'thunder-1', 'thunder-2', 'guns', 'shot']);
  for (const p of FLEET) { const f = FAMILIES[family(p)]; assert.ok(f, p.id); [...f.back, ...f.front].forEach((n) => used.add(n)); }
  for (const n of used) { assert.ok(existsSync(`public/sounds/${n}.mp3`), n); assert.ok(credits.includes(`${n}.mp3`), `${n} credit`); }
});
test('engines match their aircraft', () => { for (const [id, f] of [['spit', 'merlin'], ['f4', 'burn'], ['conc', 'burn'], ['x15', 'rocket'], ['atr72', 'tprop'], ['a388', 'fan'], ['comet', 'jet'], ['dc3', 'radial'], ['cessna', 'flat']]) assert.equal(family(byId(id)), f); });
