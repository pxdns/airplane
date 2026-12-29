// Real recordings only (see public/sounds/CREDITS.md), placed around the camera with distance, direction and Doppler.
const C = 343, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), BASE = `${import.meta.env?.BASE_URL || './'}sounds/`;
// Each engine family: what you hear behind it, what you hear in front, and how loud it is
export const FAMILIES = {
  fan: { back: ['airliner'], front: ['jet-whine'], loud: .85 }, jet: { back: ['jet'], front: ['jet-whine'], loud: .95 }, burn: { back: ['afterburner', 'afterburner-low'], front: ['f16'], loud: 1.15 }, rocket: { back: ['rocket', 'afterburner-low'], front: ['rocket'], loud: 1.2 },
  radial: { back: ['biplane'], front: ['propeller'], loud: .95 }, merlin: { back: ['merlin'], front: ['propeller'], loud: 1 }, flat: { back: ['light-plane'], front: ['light-plane'], loud: .7 }, wright: { back: ['cessna-idle'], front: ['cessna-idle'], loud: .65, pitch: .8 }, tprop: { back: ['turboprop'], front: ['atr72'], loud: .95 }, contra: { back: ['atr72'], front: ['turboprop'], loud: 1.1 },
};
export function family(p) {
  if (p.id === 'wright') return 'wright'; if (p.id === 'cub' || p.id === 'cessna') return 'flat'; if (p.id === 'spit') return 'merlin'; if (p.id === 'x15' || p.id === 'x1') return 'rocket'; if (p.id === 'tu114') return 'contra';
  if (p.kind === 'Propliner') return p.seats < 14 && p.year > 1950 ? 'flat' : 'radial'; if (p.kind === 'Turboprop') return 'tprop'; if (p.kind === 'Supersonic') return 'burn';
  if (p.kind === 'Military') return p.kmh > 1235 ? 'burn' : p.year > 1980 ? 'fan' : 'jet'; return p.year < 1968 ? 'jet' : 'fan';
}
const pitch = (p) => FAMILIES[family(p)].pitch || clamp((34 / Math.max(p.L, 7)) ** .14, .86, 1.16);

// Works with a live or an offline context, so the tests can render it
export function mixer(ac, load = (n) => fetch(`${BASE}${n}.mp3`).then((r) => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); })) {
  const raw = new Map(), bufs = new Map();
  // MP3 pads its ends with silence, so trim them and fold the tail over the start to loop without a click
  const looped = (b) => { const sr = b.sampleRate, cut = Math.round(sr * .07), x = Math.round(sr * Math.min(.5, b.duration * .15)), n = b.length - cut * 2 - x, o = ac.createBuffer(b.numberOfChannels, n, sr); for (let c = 0; c < b.numberOfChannels; c++) { const s = b.getChannelData(c), d = o.getChannelData(c); for (let i = 0; i < n; i++) d[i] = s[cut + i]; for (let i = 0; i < x; i++) { const k = i / x; d[i] = d[i] * Math.sqrt(k) + s[cut + n + i] * Math.sqrt(1 - k); } } return o; };
  const get = (n, loop = true) => { const k = n + loop; if (!raw.has(k)) raw.set(k, load(n).then((a) => new Promise((ok, no) => ac.decodeAudioData(a, ok, no))).then((b) => bufs.set(k, loop ? looped(b) : b)).catch(() => { raw.delete(k); })); return raw.get(k); };
  const out = ac.createGain(), sq = ac.createDynamicsCompressor(), top = ac.createGain(); sq.threshold.value = -14; sq.knee.value = 12; sq.ratio.value = 5; sq.attack.value = .004; sq.release.value = .22; out.connect(sq).connect(top).connect(ac.destination); top.gain.value = 1.25;
  // The valley's own echo: the tail of a real rifle shot recorded outdoors, used to answer every bang
  const echo = ac.createConvolver ? ac.createConvolver() : null, wet = ac.createGain(); wet.gain.value = .5; if (echo) { echo.connect(wet).connect(out); } const room = () => { if (!echo || echo.buffer) return !!echo; const b = bufs.get('shotfalse'); if (!b) return false; const n = Math.floor(b.sampleRate * .09), o = ac.createBuffer(2, b.length - n, b.sampleRate); for (let c = 0; c < 2; c++) { const s = b.getChannelData(0), d = o.getChannelData(c), k = c * Math.floor(b.sampleRate * .011); for (let i = 0; i < d.length - k; i++) d[i + k] = s[i + n]; } echo.buffer = o; return true; };
  const start = (b, to, on, at = 0) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = on; s.connect(to); on ? s.start(0, Math.random() * b.duration) : s.start(at); return s; };
  const pan = () => (ac.createStereoPanner ? ac.createStereoPanner() : Object.assign(ac.createGain(), { pan: { value: 0, setTargetAtTime() {} } })), go = (p, v, t, k = .06) => p.setTargetAtTime(v, t, k), quiet = () => { const g = ac.createGain(); g.gain.value = 0; return g; };
  const voices = new Map(), beds = {}; for (const n of ['wind', 'crickets']) { const g = quiet(); g.connect(out); beds[n] = g; }
  const need = (p) => { const f = FAMILIES[family(p)]; return [...new Set([...f.back, ...f.front])]; };
  function voice(p) { const F = FAMILIES[family(p)], back = quiet(), front = quiet(), far = ac.createBiquadFilter(), g = quiet(), side = pan(); far.type = 'lowpass'; far.frequency.value = 9000; back.connect(far); front.connect(far); const low = ac.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 110; low.gain.value = 0; far.connect(low).connect(g).connect(side).connect(out); const wide = [-.75, .75].map((v) => { const q = pan(); q.pan.value = v; q.connect(back); return q; }); const srcs = [...F.back.flatMap((n) => wide.map((w) => start(bufs.get(n + true), w, true))), ...F.front.map((n) => start(bufs.get(n + true), front, true))]; const v = { p, F, back, front, far, low, g, side, srcs, rate: pitch(p), hush: false }; voices.set(p.id, v); return v; }
  const play = (n, vol = 1, at = 0, where = 0, rate = 1) => { const b = bufs.get(n + false); if (!b) return void get(n, false); const g = ac.createGain(), s = pan(); g.gain.value = vol; s.pan.value = where; g.connect(s).connect(out); if (n !== 'sonic-boom' && room()) s.connect(echo); const x = start(b, g, false, at); x.playbackRate.value = rate; x.onended = () => { g.disconnect(); s.disconnect(); }; };
  // Your own guns run as one loop for as long as the trigger is held
  let gun = null, gunG = null; const guns = (on) => { const b = bufs.get('gunstrue'); if (on && !gun) { if (!b) return void get('guns'); gunG = quiet(); gunG.connect(out); gun = start(b, gunG, true); go(gunG.gain, .75, ac.currentTime, .008); } else if (!on && gun) { const s = gun, g = gunG; gun = null; go(g.gain, 0, ac.currentTime, .03); s.stop(ac.currentTime + .25); s.onended = () => g.disconnect(); play('shot', .55, ac.currentTime, 0, .85); } };
  return {
    play, guns, voices, out, warm: (p) => Promise.all(need(p).map((n) => get(n))), extras: () => Promise.all([get('wind').then(() => bufs.has('windtrue') && start(bufs.get('windtrue'), beds.wind, true)), get('crickets').then(() => bufs.has('cricketstrue') && start(bufs.get('cricketstrue'), beds.crickets, true)), get('sonic-boom', false), get('guns'), get('shot', false), get('thunder-1', false), get('thunder-2', false)]),
    grid(planes) { const ids = new Set(planes.map((p) => p.id)); for (const [id, v] of voices) if (!ids.has(id)) { v.srcs.forEach((s) => s.stop()); v.side.disconnect(); voices.delete(id); } for (const p of planes) if (!voices.has(p.id)) { const n = need(p); if (n.every((k) => bufs.has(k + true))) voice(p); else n.forEach((k) => get(k)); } },
    // list: { id, dist, side -1..1, behind -1..1 (1 is right behind it), near: closing speed in m/s, thr, me }
    set(list, { speed = 80, low = false, night = false, still = false } = {}, t = ac.currentTime) {
      go(beds.wind.gain, still ? .1 : clamp(.10 + speed / 1100, .1, .45), t, .3); go(beds.crickets.gain, low && night ? .55 : 0, t, .6);
      for (const q of list) { const v = voices.get(q.id); if (!v) continue; const r = 14 + Math.max(v.p.L, v.p.span) * 1.5, u = Math.max(0, q.dist - r) / (r * 1.3), hush = q.near > C * .96; let g = v.F.loud / (1 + u ** 1.35) * (q.me ? .9 : .55);
        if (v.hush && !hush && q.near < 0) play('sonic-boom', clamp(4 * r / (q.dist + r * 2), .15, 1.3), t, q.side * .6); v.hush = hush; const kick = q.me ? q.push || 0 : 0; g *= 1 + kick * .45; go(v.low.gain, q.me ? 5 + kick * 6 : 2, t, .15); if (hush) g = 0; // it outruns its own noise until it has passed
        const d = clamp(C / (C - clamp(q.near, -900, C * .55)), .45, 2.1), k = q.thr ?? 1; go(v.g.gain, g, t, hush ? .02 : .05); go(v.back.gain, (.5 + .42 * q.behind) * (.35 + .65 * k * k), t); go(v.front.gain, (.55 - .33 * q.behind) * (.55 + .45 * k), t); go(v.side.pan, clamp(q.side, -1, 1) * .8, t); go(v.far.frequency, clamp(16000 / (1 + Math.max(0, q.dist - r) / 260), 420, 15000), t, .08); for (const s of v.srcs) go(s.playbackRate, v.rate * d * (.76 + .24 * k) * (1 + kick * .13), t, .06); } },
  };
}

// The page's own copy. Browsers only allow sound from a tap, so wake() is called straight from the button
let ac = null, M = null, on = true, shown = true; const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
const state = () => { if (ac) (on && shown && !document.hidden ? ac.resume() : ac.suspend()).catch(() => {}); };
export const sound = {
  wake() { if (!on || !Ctx) return; if (!ac) { ac = new Ctx({ latencyHint: 'interactive' }); M = mixer(ac); M.extras(); document.addEventListener('visibilitychange', state); } shown = true; state(); },
  turn(v) { on = v; if (v) this.wake(); state(); }, hide() { shown = false; state(); }, get live() { return !!M && on && shown && ac.state === 'running'; }, get mixer() { return M; },
  guns(v) { if (this.live || !v) M?.guns(v); },
  play(n, vol, wait = 0, side, rate) { if (this.live) M.play(n, vol, ac.currentTime + wait, side, rate); },
};
