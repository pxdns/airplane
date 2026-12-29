import test from 'node:test';
import assert from 'node:assert/strict';
import { gravity, steer } from '../src/tilt.js';
import { usable, find } from '../src/radio.js';
test('tilting works held upright and held sideways', () => { const rest = gravity(50, 0); assert.deepEqual(steer(rest, rest), [0, 0]); assert.ok(steer(gravity(50, 25), rest)[0] > .3); assert.ok(steer(gravity(50, -25), rest)[0] < -.3); assert.ok(Math.abs(steer(gravity(70, 0), rest)[1]) > .7); assert.ok(steer(gravity(70, 0), rest)[1] * steer(gravity(30, 0), rest)[1] < 0);
  const side = gravity(0, -50, 90); assert.deepEqual(steer(side, side), [0, 0]); assert.ok(steer(gravity(20, -50, 90), side)[0] * steer(gravity(-20, -50, 90), side)[0] < 0); assert.ok(Math.abs(steer(gravity(0, -70, 90), side)[1]) > .7); });
test('leaning the top of the phone back towards you climbs', () => assert.ok(steer(gravity(30, 0), gravity(50, 0))[1] > 0));
test('only playable stations are kept, and dead mirrors are skipped', async () => { const ok = { name: ' A ', country: 'Norway', url_resolved: 'https://x/1', lastcheckok: 1, codec: 'MP3', hls: 0 }; assert.equal(usable([ok, ok, { ...ok, url_resolved: 'http://x/2' }, { ...ok, url_resolved: 'https://x/3', hls: 1 }, null, { ...ok, url_resolved: 'https://x/4', lastcheckok: 0 }]).length, 1); let n = 0; const l = await find('jazz', async () => { if (n++ < 2) throw new Error('down'); return Response.json([ok]); }); assert.equal(l[0].name, 'A'); assert.equal(n, 3); });
