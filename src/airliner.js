// Builds any airliner from its published dimensions and engine/tail layout.
import { Models } from './models.js';
import { fighter } from './fighter.js';
import { wingGeo, tailGeo, engines } from './fleet.js';

const K = Models.kit, PI = Math.PI;
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export function build(d) {
  if (d.shape) return fighter(d);
  if (d.like) return Models.build({ ...d, id: d.like });
  if (d.id === 'tu144') return tu144(d);
  if (Models.has(d.id)) return Models.build(d);
  return airliner(d);
}

function tu144(d) { const G = Models.build({ ...d, id: 'conc' }), sx = d.span/25.56, sz = d.L/61.66; G.children.slice().forEach((m) => { m.position.x *= sx; m.position.z *= sz; m.scale.x *= sx; m.scale.z *= sz; }); G.userData.tips = G.userData.tips.map(([x, y, z]) => [x*sx, y, z*sz]);
  const w = K.std({ color: 0xe9ebee, roughness: .3 }); K.wings(G, [[.9, 7.2, 2.6, 1.05, .05], [3.1, 8.6, 1.1, .85, .05]], w, d.L); return G; }

function paint(d) { const h = hash(d.id), s = h % 10, old = d.year < 1960, g = d.glow;
  if (old && s < 6) return { body: '#c9ced6', belly: '#aab0ba', line: g, wing: '#bcc2cb', metal: .75, rough: .3, tail: '#c9ced6' };
  if (s < 5) return { body: '#171b24', belly: '#0f1219', line: g, wing: '#2a303b', metal: .45, rough: .3, tail: '#10141c' };
  if (s < 7) return { body: '#3b4454', belly: '#252b36', line: g, wing: '#4a5261', metal: .5, rough: .32, tail: '#1a202b' };
  return { body: '#eceef2', belly: '#a9b0bb', line: g, wing: '#b9bfc9', metal: .15, rough: .26, tail: '#141925' }; }

function airliner(d) {
  const { L, D } = d, R = D/2, l = d.layout, zo = L*.45, G = K.mk(), P = paint(d), prop = /p|n/.test(l);
  K.reseed(hash(d.id) % 2147483000 + 1);
  const t = Math.min(D, L/8.6), dbl = l.includes('2') && d.id === 'a388', lobe = l.includes('B');
  const cab0 = Math.max(1.75*t, 2.4) / L, cab1 = 1 - Math.max(3.1*t, L*.24) / L, step = Math.max(.56, L/110) / L, nW = Math.floor((cab1 - cab0)/step), box = ['skyvan','s330','s360','twotter','islander','trislander','l410','skycourier'].includes(d.id), narrow = /^(trimotor|ju52)$/.test(d.id);
  const deckY = dbl ? [.335, .425] : lobe ? [.345] : [.345], wh = Math.min(.05, .38/(PI*D)*1.15), gap = narrow || prop && d.year < 1960 ? 2 : 1;
  const wins = (b, c) => { for (const y of deckY) for (let i = 0; i < nW; i += gap) { if (i % Math.ceil(nW/3) === 0) continue; b(y, wh, c(), cab0 + i*step, cab0 + (i + .52*gap)*step); } if (l.includes('H')) { const e = d.id === 'b741' ? .16 : d.id === 'b74s' ? .22 : .25; for (let u = .095; u < e; u += step*1.05) b(.418, wh, c(), u, u + step*.5); } };
  const pane = (b, c) => { const u0 = .42*t/L, u1 = .92*t/L; for (let i = 0; i < 3; i++) b(l.includes('H') ? .425 - i*.018 : .385 + i*.035, .03, c, u0 + (l.includes('H') ? .036 : 0) + (2 - i)*.0, u1 + (l.includes('H') ? .03 : 0) - i*.12*t/L); };
  const map = K.skin(2048, 512, (x, w, h, b) => { x.fillStyle = P.body; x.fillRect(0, 0, w, h); b(.09, .2, P.belly); if (d.year < 1975) { b(.345, .075, P.line === '#ffffff' ? '#8899bb' : '#22304c', .02, .97); b(.297, .012, P.line, .02, .97); } else b(.232, .013, P.line, 0, .93);
    x.fillStyle = P.tail; x.beginPath(); x.moveTo(.83*w, h); x.lineTo(.93*w, h*.5); x.lineTo(.83*w, 0); x.lineTo(w, 0); x.lineTo(w, h); x.fill();
    K.panels(x, w, h, Math.round(L/1.9), 8, P.body === '#eceef2' ? 'rgba(60,60,80,.18)' : 'rgba(0,0,0,.35)', .04); x.strokeStyle = 'rgba(150,165,190,.5)'; x.lineWidth = 2; for (const q of [cab0 - .006, (cab0 + cab1)/2, cab1 - .01]) for (const v of [.315, .685]) x.strokeRect(q*w, (v - .06)*h, Math.max(5, .9/L*w), .12*h); wins(b, () => '#0b1018'); pane(b, '#070b12'); });
  const body = K.std({ map, ...K.lights(2048, 256, (b) => { wins(b, K.warm); }), roughness: P.rough, metalness: P.metal });
  const wingM = K.std({ map: K.plain(P.wing, 8, 20, .06), roughness: P.rough + .06, metalness: P.metal + .1 }), dark = K.std({ color: 0x0c0e13, metalness: .6, roughness: .5 }), pod = K.std({ color: P.body, roughness: P.rough, metalness: P.metal }), lip = K.std({ color: 0xd8dde6, metalness: .95, roughness: .18 });
  const finM = K.std({ map: K.skin(512, 512, (x, w, h) => { const g = x.createLinearGradient(0, h, w, 0); g.addColorStop(0, P.tail); g.addColorStop(.45, P.tail); g.addColorStop(1, P.line); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = P.line; for (let i = 0; i < 3; i++) { x.globalAlpha = .9 - i*.28; x.beginPath(); x.moveTo(0, h*(.42 + i*.14)); x.lineTo(w, h*(.10 + i*.14)); x.lineTo(w, h*(.16 + i*.14)); x.lineTo(0, h*(.47 + i*.14)); x.fill(); } x.globalAlpha = 1; }), roughness: .35, metalness: .2 });
  finM.emissive.set(d.glow); finM.emissiveMap = finM.map; finM.emissiveIntensity = .16;

  // Body
  const e = box ? 5 : narrow ? 6 : 2, hT = dbl ? 1.2 : lobe ? 1.18 : 1, hB = dbl ? 1.16 : lobe ? 1.05 : 1, n1 = l[0] === 'n';
  const st = n1 ? [[.1, 0, R*.5, R*.5, R*.5], [t*.12, 0, R*.62, R*.62, R*.62], [t*.8, 0, R*.7, R*.75, R*.75, e > 2 ? 4 : 2.4], [t*1.25, 0, R*.95, R*1.05, R*.95, e > 2 ? e : 3], [t*1.9, 0, R, R*1.1, R, e > 2 ? e : 3]] :
    [[0, -R*.28, R*.03, R*.03, R*.03], [t*.1, -R*.26, R*.3, R*.3, R*.28], [t*.35, -R*.2, R*.56, R*.58, R*.55, e > 2 ? 3 : 2], [t*.75, -R*.1, R*.8, R*.86*hT, R*.8, e > 2 ? 3.5 : 2], [t*1.25, 0, R*.95, R*.97*hT, R*.95*hB, e], [t*1.8, 0, R, R*hT, R*hB, e]];
  if (l.includes('H')) { st[2][3] = R*.75; st[3][3] = R*1.22; st[4][3] = R*1.45; st[5][3] = R*1.5; const he = d.id === 'b741' ? .19 : d.id === 'b74s' ? .27 : .29; st.push([L*he, 0, R, R*1.5, R], [L*(he + .045), 0, R, R*1.3, R], [L*(he + .09), 0, R, R*1.06, R], [L*(he + .13), 0, R, R, R]); }
  const s1 = L - Math.max(3.1*t, L*.27), k = (L - s1); st.push([s1, 0, R, R*hT, R*hB, e], [s1 + k*.35, R*.10, R*.88, R*.9*hT, R*.86*hB, e > 2 ? 3 : 2], [s1 + k*.68, R*.34, R*.56, R*.62, R*.56], [s1 + k*.92, R*.56, R*.24, R*.3, R*.24], [L, R*.64, R*.05, R*.07, R*.05]);
  G.add(K.loft(st, body, L, 0, 0, 40, 6));

  // Wing
  const g = wingGeo(d), high = /^h|h/.test(l) && !/^w|^l/.test(l), z0 = high ? R*(e > 2 ? 1.04 : .92) : -R*.62, di = high ? (d.sweep > 12 ? -.045 : .012) : d.sweep > 12 ? .092 : .085, th = d.sweep > 12 ? .115 : .15;
  const W = []; for (let i = 0; i <= 10; i++) { const x = g.h*(i < 10 ? i/10*.97 : .97); W.push([x, g.le(x), g.c(x), z0 + x*di + (d.sweep > 12 && !high ? (x/g.h)**2*g.h*.028 : 0), th*(1 - .28*x/g.h)]); }
  const tp = W[W.length - 1], tc = g.c(g.h);
  if (l.includes('W')) { const up = Math.max(d.span*.036, .8); W.push([g.h*.988, g.le(g.h) + tc*.12, tc*.86, tp[3] + up*.14, .08], [g.h*.997, g.le(g.h) + tc*.45, tc*.62, tp[3] + up*.5, .07], [g.h, g.le(g.h) + tc*.85, tc*.3, tp[3] + up, .06]); }
  else W.push([g.h, g.le(g.h) + tc*.4, tc*.55, tp[3] + .03*g.h*di, .06]);
  K.wings(G, W, wingM, L);
  if (!prop && !high) G.add(K.loft([[g.le(0) - D*.5, -R*.7, .05, .05, .05], [g.le(0) + g.c(0)*.2, -R*.72, R*.86, R*.3, R*.42], [g.le(0) + g.c(0)*.8, -R*.72, R*.86, R*.3, R*.42], [g.le(0) + g.c(0) + D*.7, -R*.6, .05, .05, .05]], pod, L));
  if (high && prop && D < 2.2) for (const s of [-1, 1]) K.rod(G, [s*R*.9, -R*.7, g.le(0) + g.c(0)*.4 - zo], [s*g.h*.42, z0 + g.h*.42*di, g.le(0) + g.c(0)*.4 - zo], .05, wingM, 2);

  // Tail
  const q = tailGeo(d), f = q.fin, fb = R*.45, fin = (ox, scale = 1, y0 = fb) => K.surf([[y0, f.s0, f.root*scale, 0, .1], [y0 + f.H*.12*scale, f.s0 + f.H*.12*f.tan*scale, f.root*.92*scale, 0, .1], [y0 + (R*.55 + f.H)*scale, f.s0 + (R*.55 + f.H)*f.tan*scale*.9, f.tip*scale, 0, .09]], finM, L, 0, ox);
  const ty = q.T ? fb + R*.55 + f.H - .05 : l.includes('C') ? fb + f.H*.5 : R*.42;
  if (l.includes('X') || l.includes('V')) { const xs = l.includes('X') ? [0, .97, -.97] : [.97, -.97]; xs.forEach((u) => G.add(fin(u*q.h, l.includes('X') ? .5 : .56, u ? R*.05 : R*.4))); } else G.add(fin(0));
  let ss = q.s0; if (q.T) ss = Math.min(f.s0 + (R*.55 + f.H)*f.tan*.9 - q.root*.12, L*1.03 - q.root);
  const sd = q.T ? .0 : d.sweep > 12 ? .12 : .02; K.wings(G, [[0, ss, q.root, ty, .09], [q.h*.95, ss + q.h*.95*q.sw, q.tip*1.08, ty + q.h*sd, .08], [q.h, ss + q.h*q.sw + q.tip*.3, q.tip*.6, ty + q.h*sd, .06]], wingM, L);

  // Engines
  const nac = (x, y, s, r, len, fan) => { const a = fan ? [[s, y, r*.82, r*.82, r*.82], [s + r*.16, y, r*.96, r*.96, r*.96], [s + len*.3, y, r, r, r], [s + len*.68, y, r*.8, r*.8, r*.8], [s + len*.70, y, r*.52, r*.52, r*.52], [s + len, y, r*.2, r*.2, r*.2]] : [[s, y, r*.74, r*.74, r*.74], [s + r*.3, y, r*.92, r*.92, r*.92], [s + len*.35, y, r, r, r], [s + len*.8, y, r*.86, r*.86, r*.86], [s + len, y, r*.6, r*.6, r*.6]]; G.add(K.loft(a, pod, L, x, 0, 28, 4)); const T = K.T, di2 = new T.Mesh(new T.CircleGeometry(r*.8, 28), dark); di2.rotation.y = PI; di2.position.set(x, y, s + r*.1 - zo); G.add(di2); const rg = new T.Mesh(new T.TorusGeometry(r*.84, r*.075, 8, 30), lip); rg.position.set(x, y, s + r*.03 - zo); G.add(rg); if (fan) { const c = new T.Mesh(new T.ConeGeometry(r*.24, r*.45, 14), lip); c.rotation.x = -PI/2; c.position.set(x, y, s - zo); G.add(c); for (let i = 0; i < 18; i++) { const bl = new T.Mesh(FB.get(T), lip); bl.scale.set(r, r, r); bl.position.set(x, y, s + r*.07 - zo); bl.rotation.z = i/18*2*PI; G.add(bl); } } const ex = new T.Mesh(new T.CircleGeometry(r*(fan ? .2 : .56), 18), EX.get(T)); ex.position.set(x, y, s + len + .01 - zo); G.add(ex); };
  const wy = (x) => z0 + x*di; const strut = (x, y0, y1, s, c) => G.add(K.surf([[Math.min(y0, y1), s, c, 0, .07], [Math.max(y0, y1), s + c*.25, c*1.05, 0, .07]], pod, L, 0, x)); const fan = l.includes('F');
  for (const E of engines(d, g)) for (const s of E.x ? [-1, 1] : [1]) { const x = s*E.x;
    if (E.kind === 'pod') { const y = wy(E.x) - E.r*(d.id === 'b732' ? .9 : fan ? 1.18 : 1.75); nac(x, y, E.s, E.r, E.len, fan); strut(x, y + E.r*.8, wy(E.x) + .05, E.s + E.len*.35, E.len*.75); }
    else if (E.kind === 'high') { const y = wy(E.x) - E.r*1.15; nac(x, y, E.s, E.r, E.len, fan); strut(x, y + E.r*.8, wy(E.x) + .05, E.s + E.len*.35, E.len*.7); }
    else if (E.kind === 'over') { const y = wy(E.x) + E.r*1.9; nac(x, y, E.s, E.r, E.len, fan); strut(x, wy(E.x), y - E.r*.7, E.s + E.len*.2, E.len*.55); }
    else if (E.kind === 'rear' || E.kind === 'rear2') { const y = R*.36; nac(x, y, E.s, E.r, E.len, fan); if (E.kind === 'rear') G.add(K.surf([[R*.5, E.s + E.len*.2, E.len*.55, y, .12], [E.x, E.s + E.len*.2, E.len*.5, y, .12]], pod, L, s)); }
    else if (E.kind === 'root') { nac(x, z0 + .15, E.s, E.r, E.len, false); }
    else if (E.kind === 'sduct') { const r = E.r*1.05, s0 = f.s0 - E.r*2.2, y = R + r*.75; G.add(K.loft([[s0, y, r*.8, r*.8, r*.8], [s0 + r*.4, y, r, r, r], [s0 + r*3, y*.94, r*.95, r*.9, r*1.3], [s0 + r*7, y*.7, r*.4, r*.4, r*.9]], pod, L)); const T = K.T, c = new T.Mesh(new T.CircleGeometry(r*.8, 24), dark); c.rotation.y = PI; c.position.set(0, y, s0 + .04 - zo); G.add(c); const ex = new T.Mesh(new T.CircleGeometry(R*.2, 18), EX.get(T)); ex.position.set(0, R*.62, L - .1 - zo); G.add(ex); }
    else if (E.kind === 'tail') { const y = R + E.r*1.5; nac(0, y, f.s0 - E.r*.3, E.r, E.len*1.15, true); }
    else { // propellers
      let y = E.kind === 'nose' ? 0 : E.kind === 'hang' ? wy(E.x) - E.r*2.4 : E.kind === 'fin' ? fb + f.H*.72 : wy(E.x) - (high ? E.r*.55 : -E.r*.15), s0 = E.kind === 'fin' ? f.s0 + f.H*.3 : E.s; const jetp = d.kind === 'Turboprop', r = E.r;
      if (E.kind !== 'nose') G.add(K.loft(jetp ? [[s0, y, r*.5, r*.5, r*.5], [s0 + r*.8, y, r*.82, r*.8, r*.95], [s0 + r*2.4, y, r, r, r*1.25], [s0 + E.len*.72, y, r*.85, r*.75, r*1.05], [s0 + E.len, y, r*.12, r*.12, r*.15]] : [[s0, y, r*.95, r*.95, r*.95], [s0 + r*.3, y, r*1.12, r*1.12, r*1.12], [s0 + r*2, y, r*1.15, r*1.15, r*1.2], [s0 + E.len*.7, y, r*.8, r*.7, r*.95], [s0 + E.len, y, r*.1, r*.1, r*.12]], pod, L, x, 0, 24, 4));
      if (!jetp) { const T = K.T, c = new T.Mesh(new T.CircleGeometry(E.kind === 'nose' ? R*.5 : r*.94, 22), dark); c.rotation.y = PI; c.position.set(x, y, s0 + (E.kind === 'nose' ? .08 : -.01) - zo); G.add(c); }
      if (E.kind === 'hang') { K.rod(G, [x - .3, y + r*.8, s0 + r*2 - zo], [x - .5, wy(E.x), s0 + r*3 - zo], .05, dark); K.rod(G, [x + .3, y + r*.8, s0 + r*2 - zo], [x + .5, wy(E.x), s0 + r*3 - zo], .05, dark); }
      const bl = d.year < 1945 ? (d.year < 1934 ? 2 : 3) : d.year < 1978 ? 4 : ['atr42','atr72','q400','s2000','f50','atp','d328','il114'].includes(d.id) ? 6 : 4; K.prop(G, x, y, s0 - .16 - zo, E.prop, Math.min(bl, 6), { spin: r*.34, spinMat: lip }); if (l.includes('D')) K.prop(G, x, y, s0 - .8 - zo, E.prop, 4, { spin: r*.3, spinMat: lip, rpm: -26 }); } }
  if (l.includes('G')) { const wz = g.le(0) + g.c(0)*.45, wr = Math.max(.3, D*.2), yy = -R*1.35 - wr*.5; for (const s of [-1, 1]) { K.rod(G, [s*R*.75, -R*.7, wz - zo], [s*(R + .7), yy, wz - zo], .06, pod); K.wheel(G, s*(R + .75), yy, wz - zo, wr); } const nz = narrow ? L*.93 : t*1.0; K.rod(G, [0, narrow ? 0 : -R*.7, nz - zo], [0, narrow ? -R*.7 : yy + .1, nz - zo], .06, pod); K.wheel(G, 0, narrow ? -R*.75 : yy + .1, nz - zo, wr*.75); }
  const tip = W[W.length - 1]; G.userData.tips = [[g.h, tip[3], tip[1] + tip[2]*.9 - zo], [-g.h, tip[3], tip[1] + tip[2]*.9 - zo]]; G.userData.tailTop = [0, fb + R*.55 + f.H, f.s0 + (R*.55 + f.H)*f.tan*.9 + f.tip - zo]; return G;
}
const FB = { g: null, get(T) { if (!this.g) { this.g = new T.PlaneGeometry(.13, .56); this.g.translate(0, .5, 0); this.g.rotateY(.6); } return this.g; } };
const EX = { m: null, get(T) { return this.m ||= new T.MeshBasicMaterial({ color: 0xff9a55 }); } };
