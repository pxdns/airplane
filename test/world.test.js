import test from 'node:test';
import assert from 'node:assert/strict';
import { world, flight, tables, listed, clean, PARTS } from '../api/_world.js';
import { fit, dist, bearing, ahead } from '../src/geo.js';

const t = tables(), at = (c) => t.airports[c], q = (o) => new URLSearchParams(o);
test('distances and bearings match known values', () => { const s = at('YSSY'), l = at('EGLL'); assert.ok(Math.abs(dist(s[3], s[4], l[3], l[4]) - 17016) < 40); const [a, b] = ahead(0, 0, 90, 1111.9); assert.ok(Math.abs(a) < .01 && Math.abs(b - 10) < .02); assert.ok(Math.abs(bearing(0, 0, 10, 0)) < .01); });
test('the listed direction is used when the aircraft agrees', () => assert.deepEqual(fit(['EGLL', 'KJFK'], at, { lat: 53, lon: -20, hdg: 280, climb: 0 }), ['EGLL', 'KJFK', 0]));
test('a stale table entry is turned round when the aircraft is clearly going the other way', () => { assert.deepEqual(fit(['KMIA', 'EGLL'], at, { lat: 50.98, lon: -1.51, hdg: 255, climb: 1408 }), ['EGLL', 'KMIA', 1]); assert.deepEqual(fit(['KMIA', 'EGLL'], at, { lat: 45, lon: -40, hdg: 245, climb: 0 }), ['EGLL', 'KMIA', 1]); });
test('a route the aircraft is nowhere near is refused', () => assert.equal(fit(['EGLL', 'KJFK'], at, { lat: -33, lon: 151, hdg: 280, climb: 0 }), null));
test('the right leg of a multi-stop flight is chosen', () => assert.deepEqual(fit(['YSSY', 'WSSS', 'EGLL'], at, { lat: 25, lon: 75, hdg: 315, climb: 0 }), ['WSSS', 'EGLL', 0]));
const ac = { flight: 'QFA1   ', t: 'A388', lat: 25, lon: 75, alt_baro: 38000, gs: 490, track: 315, baro_rate: 0, seen_pos: 1 };
test('private, military and non-airline aircraft never get through', () => assert.equal(clean([{ ...ac, dbFlags: 1 }, { ...ac, dbFlags: 8 }, { ...ac, flight: 'N123AB' }, { ...ac, flight: '' }, { ...ac, t: 'GLF6' }]).length, 0));
test('a world part joins routes and survives circles that fail', async () => { let n = 0; const r = await world(q({ part: 0 }), async () => (n++ % 2 ? new Response('', { status: 500 }) : Response.json({ ac: [ac] }))); assert.equal(n, PARTS[0].length); assert.equal(r.body.flights.length, 1); assert.equal(r.body.airlines.QFA, t.airlines.QFA); assert.equal((await world(q({ part: 0 }), async () => { throw new Error(); })).status, 502); });
test('odd input is refused without fetching', async () => { const no = () => assert.fail(); for (const p of ['x', '9', '', '-1']) assert.equal((await world(q({ part: p }), no)).status, 400); assert.equal((await world(q({}), no)).status, 400); assert.equal((await flight(q({ q: '../../x' }), no)).status, 400); });
test('flight numbers become callsigns', async () => { let u; const r = await flight(q({ q: 'qf 1' }), async (x) => { u = x; return Response.json({ ac: [ac] }); }); assert.match(u, /callsign\/QFA1$/); assert.equal(r.body.flights[0][0], 'QFA1'); assert.ok(listed('QFA1')); });
test('a flight that is not in the air still gives its listed route', async () => { const r = await flight(q({ q: 'QF1' }), async () => Response.json({ ac: [] })); assert.equal(r.body.flights.length, 0); assert.ok(r.body.stops.length >= 2); });
