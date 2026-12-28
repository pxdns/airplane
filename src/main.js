import './style.css';
import { FLEET, byId } from './fleet.js';
import { S, $, fmt, esc, fly, save, onChange, applyTheme, setTheme, getTheme, themes, changed } from './state.js';
import { hangar } from './hangar.js';
import { setStudio, theme as studioTheme, nudge, testFrames, frame } from './studio.js';
import './live.js';

// Featured sheets
const FEATURE = [
  ['conc', 'BAC and Aérospatiale', 'A passenger jet that cruised at twice the speed of sound. The airframe stretched 6 to 10 inches as it heated up.', '2,179', 'km/h, Mach 2.04'],
  ['a388', 'Airbus', 'Two full decks from nose to tail, on a wing almost 80 metres across.', '853', 'seats at its densest'],
  ['tu114', 'Tupolev', 'Swept wings and eight contra-rotating propellers, nearly keeping pace with the jets.', '870', 'km/h, on propellers'],
  ['dc3', 'Douglas', 'First flew on 17 December 1935, thirty-two years to the day after the Wright brothers.', '370', 'km/h, flat out'],
  ['x15', 'North American', 'Dropped from a B-52, then lit its rocket. No crewed aeroplane has gone faster.', '7,274', 'km/h, 3 October 1967'],
];
$('features').innerHTML = FEATURE.map(([id, by, text, n, unit]) => { const p = byId(id); return `<section class="sheet-s" id="s-${id}" data-plane="${id}" data-pose="right" data-name="${esc(p.name)}"><div class="in"><h2>${esc(p.name)}</h2><p class="meta rule-i">${by}<i></i>${p.year}</p><p class="lede">${text}</p><p class="stat"><b data-n="${n}">${n}</b> <span>${unit}</span></p><button type="button" class="link" data-go="${id}">Fly it</button></div></section>`; }).join('');
$('features').addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) { fly(b.dataset.go); $('board').scrollIntoView(); } });
document.querySelectorAll('[data-count]').forEach((e) => { e.textContent = FLEET.length; });

// Split the title into letters for the entrance; screen readers get the plain words
const h1 = document.querySelector('h1'); h1.setAttribute('aria-label', h1.textContent); let li = 0; h1.innerHTML = h1.textContent.split(' ').map((w) => `<span class="w" aria-hidden="true">${[...w].map((c) => `<span class="c" style="--i:${li++}">${c}</span>`).join('')}</span>`).join(' ');

// Tick rail, reveals, and the aircraft behind each sheet
const sheets = [...document.querySelectorAll('[data-name]')]; $('rail').innerHTML = sheets.map((s) => `<a href="#${s.id}" aria-label="${s.dataset.name}"><span>${s.dataset.name}</span></a>`).join('');
const still = matchMedia('(prefers-reduced-motion:reduce)').matches; let here = null;
const look = (s) => { if (s === here) return; here = s; [...$('rail').children].forEach((a, i) => a.toggleAttribute('aria-current', sheets[i] === s)); document.body.classList.toggle('named', s.id !== 'top'); $('studio').classList.toggle('off', s.dataset.pose === 'none' || (s.id === 'board' && innerWidth < innerHeight)); if (s.dataset.pose !== 'none') setStudio(s.dataset.plane || S.sel, s.dataset.pose || 'right'); };
const seen = () => { const y = innerHeight * .5; look(sheets.findLast((s) => s.getBoundingClientRect().top <= y) || sheets[0]); }; addEventListener('scroll', seen, { passive: true }); addEventListener('resize', seen);
const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; io.unobserve(e.target); e.target.classList.add('in-view'); const b = e.target.querySelector('[data-n]'); if (!b || still) return; const end = +b.dataset.n.replace(/\D/g, ''), t0 = performance.now(); const tick = (t) => { const k = Math.min(1, Math.max(0, t - t0) / 900); b.textContent = k < 1 ? fmt(end * (1 - (1 - k) ** 3)) : b.dataset.n; if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }), { threshold: .18 });
if (!still) { document.documentElement.classList.add('anim'); sheets.forEach((s) => io.observe(s)); }
let px = null; addEventListener('pointerdown', (e) => { px = S.site && !e.target.closest('a,button,input,select,label,canvas#scope,.fleet') ? e.clientX : null; }); addEventListener('pointermove', (e) => { if (px === null || !e.buttons) return; nudge((e.clientX - px) * .005); px = e.clientX; }); addEventListener('pointerup', () => { px = null; });

// Theme
const paintTheme = () => { $('theme').textContent = { auto: 'Auto', light: 'Light', dark: 'Dark' }[getTheme()]; $('theme').setAttribute('aria-label', `Theme: ${getTheme()}. Change theme`); studioTheme(); };
$('theme').addEventListener('click', () => { const flip = () => setTheme(themes[(themes.indexOf(getTheme()) + 1) % 3]); document.startViewTransition && !still ? document.startViewTransition(flip) : flip(); }); onChange((w) => { if (w === 'theme') paintTheme(); }); applyTheme();

// Hangar and boarding pass
hangar($('hang1'), { look: (id) => setStudio(id, 'right') });
const form = $('pass'); $('call').value = S.call; for (const k of ['mode', 'route', 'time', 'dist']) form.elements[k].value = String(S[k]); $('role').value = S.role; if (!$('role').value) $('role').selectedIndex = 0;
const pass = () => { const p = byId(S.sel); $('stub').textContent = `${S.role}, ${p.name}, against ${S.on.length - 1} ${S.on.length === 2 ? 'other' : 'others'}.`; }; pass(); onChange((w) => { if (w === 'grid') { pass(); if (here?.id === 'board') setStudio(S.sel, 'board'); } });
form.addEventListener('input', () => { S.call = $('call').value.trim() || 'Firefly 7'; S.role = $('role').value; for (const k of ['mode', 'route', 'time']) S[k] = form.elements[k].value; S.dist = +form.elements.dist.value; save(); pass(); });

// Take off: the race engine and its world load only now
let enter = null, going = false; const bootEl = $('boot');
form.addEventListener('submit', async (e) => { e.preventDefault(); if (going) return; going = true; const y = scrollY; try { if (!enter) { bootEl.hidden = false; const { boot } = await import('./race.js'); enter = await boot({ tell: (t, k) => { $('bootT').textContent = t; $('bootL').style.transform = `scaleX(${k})`; }, exit: () => { document.body.classList.remove('racing'); $('site').hidden = false; $('studio').hidden = false; for (const k of ['mode', 'route', 'time', 'dist']) form.elements[k].value = String(S[k]); scrollTo({ top: y, behavior: 'instant' }); changed('site'); } }); } $('site').hidden = true; $('studio').hidden = true; document.body.classList.add('racing'); await enter(); } catch (err) { console.error(err); S.site = true; $('site').hidden = false; $('studio').hidden = false; $('hud').hidden = true; document.body.classList.remove('racing'); $('stub').textContent = 'This device could not start the 3D race. A recent version of Chrome, Edge, Safari or Firefox should work.'; } finally { bootEl.hidden = true; going = false; } });

const clock = () => { $('clockNow').textContent = new Date().toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }); }; clock(); setInterval(clock, 10000); seen();
if (window.__test) window.__page = { S, testFrames, setStudio, seen, frame };
