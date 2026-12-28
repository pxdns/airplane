import test from 'node:test';
import assert from 'node:assert/strict';
import { live, tidy } from '../api/_live.js';
import { HUBS, TYPES } from '../src/hubs.js';
import { byId } from '../src/fleet.js';

const jet = { hex: 'abc123', r: 'VH-XYZ', t: 'B738', flight: 'TST1  ', lat: -33.9, lon: 151.2, alt_baro: 12000, gs: 300.4, track: 90.2, baro_rate: 900, seen_pos: 2 };
const q = (o) => new URLSearchParams(o);

test('every type code points at an aircraft in the fleet', () => { for (const id of Object.values(TYPES)) assert.ok(byId(id), id); });
test('keeps airliners and passes on only what the page needs', () => assert.deepEqual(tidy({ ac: [jet] }), [{ id: 'b738', t: 'B738', flight: 'TST1', lat: -33.9, lon: 151.2, alt: 12000, kt: 300, hdg: 90, climb: 900 }]));
test('drops military, private, restricted, parked, stale and unknown aircraft', () => assert.equal(tidy({ ac: [{ ...jet, dbFlags: 1 }, { ...jet, dbFlags: 4 }, { ...jet, dbFlags: 8 }, { ...jet, alt_baro: 'ground' }, { ...jet, seen_pos: 200 }, { ...jet, t: 'GLF6' }, { ...jet, lat: undefined }] }).length, 0));
test('refuses places and ranges that are not on the list', async () => { const no = () => assert.fail('must not fetch'); assert.equal((await live(q({ hub: 'x', range: 100 }), no)).status, 400); assert.equal((await live(q({ hub: 'sydney', range: 9999 }), no)).status, 400); });
test('falls back to the second network, then says so when both fail', async () => { let n = 0; const ok = await live(q({ hub: 'sydney', range: 100 }), async () => (n++ ? Response.json({ ac: [jet] }) : new Response('', { status: 503 }))); assert.equal(ok.body.source, 'airplanes.live'); assert.equal(ok.body.aircraft.length, 1); assert.equal((await live(q({ hub: 'sydney', range: 100 }), async () => { throw new Error('down'); })).status, 502); });
test('hubs are real coordinates', () => { for (const [, la, lo] of Object.values(HUBS)) assert.ok(Math.abs(la) < 60 && Math.abs(lo) <= 180); });
