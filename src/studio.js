// The drafted aircraft behind the page: any model in the fleet, drawn as ink on paper
import * as T from 'three';
import { byId } from './fleet.js';
import { build } from './airliner.js';
import { isDark, S, $ } from './state.js';

const cv = $('studio'); let R; try { R = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: !!window.__test }); } catch { /* the page reads fine without it */ }
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 1, 900), root = new T.Group(); scene.add(root); const U = { ink: { value: new T.Color() }, paper: { value: new T.Color() }, act: { value: new T.Color() }, inv: { value: new T.Matrix4() }, cut: { value: 1 }, gap: { value: 1.6 } };
const VS = 'varying vec3 vN,vV,vO;varying vec2 vU;uniform mat4 inv;void main(){vec4 w=modelMatrix*vec4(position,1.);vO=(inv*w).xyz;vec4 v=viewMatrix*w;vV=-v.xyz;vN=normalMatrix*normal;vU=uv;gl_Position=projectionMatrix*v;}';
const FS = `varying vec3 vN,vV,vO;varying vec2 vU;uniform vec3 ink,paper,act;uniform float cut,gap,hasW;uniform sampler2D win;
 float ln(float v,float w){float f=fwidth(v);float d=abs(fract(v-.5)-.5)/max(f,1e-5);return (1.-smoothstep(w-.5,w+.5,d))*(1.-smoothstep(.25,.6,f));}
 void main(){if(vO.z>cut)discard;vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 v=normalize(vV);float f=abs(dot(n,v));float e=(1.-smoothstep(.14,.30,f))*smoothstep(.002,.02,length(fwidth(n)));
  float s=ln(vO.z/gap,.55)*.5+ln((abs(vO.x)+.001)/gap,.5)*.26;float key=dot(n,normalize(vec3(-.35,.8,.45)));float shade=smoothstep(.35,-.7,key);float h=ln((gl_FragCoord.x+gl_FragCoord.y)/7.,.6)*shade*.55;
  float w=0.;if(hasW>.5){vec3 t=texture2D(win,vU).rgb;w=smoothstep(.2,.6,t.r);}float a=max(max(e*.92,s),max(h,w*.85));vec3 c=mix(paper,ink,shade*.07);c=mix(c,ink,a);float edge=smoothstep(cut-.5,cut,vO.z);c=mix(c,act,edge);gl_FragColor=vec4(c,1.);}`;
let cur = null, want = null, L = 60, t0 = 0, yaw = 0, spin = 0, dirty = true, shot = null, drag = null; const cache = new Map();
function get(id) { if (cache.has(id)) return cache.get(id); const g = build(byId(id)), kill = []; g.traverse((m) => { if (!m.isMesh) return; const o = m.material; if (o.transparent && !(m.parent && m.parent.userData.rpm && o.opacity > .3)) { kill.push(m); return; } const k = o.emissiveMap && o.emissiveIntensity > 1 ? o.emissiveMap : null; m.material = new T.ShaderMaterial({ uniforms: { ...U, hasW: { value: k ? 1 : 0 }, win: { value: k } }, vertexShader: VS, fragmentShader: FS, side: T.DoubleSide, extensions: { derivatives: true } }); }); kill.forEach((m) => m.parent.remove(m)); const box = new T.Box3().setFromObject(g), c = box.getCenter(new T.Vector3()); g.position.sub(c); const h = new T.Group(); h.add(g); h.userData = { off: c, box: box.getSize(new T.Vector3()) }; cache.set(id, h); if (cache.size > 6) { const old = [...cache.keys()].find((k) => k !== cur && k !== id); if (old) { cache.get(old).traverse((m) => m.geometry && m.geometry.dispose()); cache.delete(old); } } return h; }
const POSE = { cover: [.62, .44, .04, .17, 1.42], right: [.70, .56, .23, .02, 1.12], board: [.70, .42, .22, .22, .95] };
export function setStudio(id, pose = 'right') { want = id; const p = POSE[pose]; if (!shot) shot = { p: [...p], to: p }; else shot.to = p; dirty = true; }
export function theme() { const d = isDark(); U.ink.value.set(d ? '#e9e9e4' : '#17181a'); U.paper.value.set(d ? '#0e0f11' : '#f3f3ee'); U.act.value.set(d ? '#8ea0ff' : '#2742ff'); dirty = true; }
function size() { if (!R) return; const w = cv.clientWidth, h = cv.clientHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(w, h, false); cam.aspect = w / h; dirty = true; }
let last = 0; export function frame(t = performance.now()) { if (!R) return; const dt = Math.min(.05, (t - last) / 1000); last = t; if (!S.site || document.hidden) return;
  if (want !== cur) { if (cur && !calm && U.cut.value > -L) { U.cut.value -= dt * L * 2.6; dirty = true; } if (!cur || calm || U.cut.value <= -L * .6) { root.clear(); const g = get(want); root.add(g); cur = want; const b = g.userData.box; L = Math.max(b.x, b.z); U.gap.value = Math.max(.42, b.z / 38); U.cut.value = calm ? L : -b.z * .55; cur0(g); } dirty = true; }
  else if (U.cut.value < L * .75) { U.cut.value += dt * L * .72; dirty = true; }
  for (let i = 0; i < 5; i++) { const d = shot.to[i] - shot.p[i]; if (Math.abs(d) > .0005) { shot.p[i] += calm ? d : d * Math.min(1, dt * 3.2); dirty = true; } } if (!calm && !drag) { spin += dt * .055; dirty = true; } if (!dirty) return; dirty = false;
  let [ya, pi, ox, oy, sc] = shot.p; const w = cv.clientWidth, h = cv.clientHeight, tall = w / h < .85; if (!tall && w < 640) { ox = 0; oy = -.03; sc = 1.02; } root.rotation.set(0, Math.PI * 0 + ya + Math.sin(spin) * .32 + yaw, 0); const fit = tall ? 1.05 * h / w * .5 : Math.max(.62, .92 / (w / h)); const dist = L * fit / Math.tan(cam.fov * Math.PI / 360) * 1.02 / sc; cam.position.set(0, Math.sin(pi) * dist, Math.cos(pi) * dist); cam.near = dist * .2; cam.far = dist * 3; cam.lookAt(0, 0, 0); cam.setViewOffset(w, h, tall ? 0 : -ox * w, tall ? h * .22 : oy * h, w, h); cam.updateProjectionMatrix(); root.updateMatrixWorld(true); U.inv.value.copy(root.matrixWorld).invert(); R.render(scene, cam); }
function cur0() { yaw = 0; }
const loop = (t) => { requestAnimationFrame(loop); frame(t); }; if (R) { theme(); new ResizeObserver(size).observe(cv); size(); if (!window.__test) requestAnimationFrame(loop); }
export const nudge = (dx) => { yaw += dx; dirty = true; };
export const testFrames = (n) => { for (let i = 0; i < n; i++) { last = performance.now() - 40; dirty = true; frame(performance.now()); } };
