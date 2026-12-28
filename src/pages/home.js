import '../common.js';
import { still } from '../common.js';
import { FLEET, byId } from '../fleet.js';
import { S, $, fmt, esc, fly, onChange } from '../state.js';
import { setStudio, theme as studioTheme, nudge, testFrames, frame } from '../studio.js';
// Featured sheets
const FEATURE = [
  ['conc', 'BAC and Aérospatiale', 'A passenger jet that cruised at twice the speed of sound. The airframe stretched 6 to 10 inches as it heated up.', '2,179', 'km/h, Mach 2.04'],
  ['sr71', 'Lockheed', 'Set the world speed record on 28 July 1976, and no crewed jet has officially beaten it since.', '3,530', 'km/h, 28 July 1976'],
  ['f4', 'McDonnell', 'A two-seat Navy fighter that took the world speed record from the Soviet Union in November 1961.', '2,585', 'km/h, 22 November 1961'],
  ['xb70', 'North American', 'A Mach 3 bomber that folded its wingtips down to ride its own shock wave. Only two were built.', '3,309', 'km/h, near Mach 3.1'],
  ['a388', 'Airbus', 'Two full decks from nose to tail, on a wing almost 80 metres across.', '853', 'seats at its densest'],
  ['tu114', 'Tupolev', 'Swept wings and eight contra-rotating propellers, nearly keeping pace with the jets.', '870', 'km/h, on propellers'],
  ['dc3', 'Douglas', 'First flew on 17 December 1935, thirty-two years to the day after the Wright brothers.', '370', 'km/h, flat out'],
  ['x15', 'North American', 'Dropped from a B-52, then lit its rocket. No crewed aeroplane has gone faster.', '7,274', 'km/h, 3 October 1967'],
];
$('features').innerHTML = FEATURE.map(([id, by, text, n, unit]) => { const p = byId(id); return `<section class="sheet-s" id="s-${id}" data-plane="${id}" data-pose="right" data-name="${esc(p.name)}"><div class="in"><h2>${esc(p.name)}</h2><p class="meta rule-i">${by}<i></i>${p.year}</p><p class="lede">${text}</p><p class="stat"><b data-n="${n}">${n}</b> <span>${unit}</span></p><button type="button" class="link" data-go="${id}">Fly it</button></div></section>`; }).join('');
$('features').addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) { fly(b.dataset.go); location.href = './fly.html'; } });
document.querySelectorAll('[data-count]').forEach((e) => { e.textContent = FLEET.length; });

// Split the title into letters for the entrance; screen readers get the plain words
const h1 = document.querySelector('h1'); h1.setAttribute('aria-label', h1.textContent); let li = 0; h1.innerHTML = h1.textContent.split(' ').map((w) => `<span class="w" aria-hidden="true">${[...w].map((c) => `<span class="c" style="--i:${li++}">${c}</span>`).join('')}</span>`).join(' ');

// Tick rail, reveals, and the aircraft behind each sheet
document.body.insertAdjacentHTML('beforeend', '<nav id="rail" aria-label="Sheets"></nav>'); const sheets = [...document.querySelectorAll('[data-name]')]; $('rail').innerHTML = sheets.map((s) => `<a href="#${s.id}" aria-label="${s.dataset.name}"><span>${s.dataset.name}</span></a>`).join('');
let here = null;
const look = (s) => { if (s === here) return; here = s; [...$('rail').children].forEach((a, i) => a.toggleAttribute('aria-current', sheets[i] === s)); $('studio').classList.toggle('off', s.dataset.pose === 'none'); if (s.dataset.pose !== 'none') setStudio(s.dataset.plane || S.sel, s.dataset.pose || 'right'); };
const seen = () => { const y = innerHeight * .5; look(sheets.findLast((s) => s.getBoundingClientRect().top <= y) || sheets[0]); }; addEventListener('scroll', seen, { passive: true }); addEventListener('resize', seen);
const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; io.unobserve(e.target); e.target.classList.add('in-view'); const b = e.target.querySelector('[data-n]'); if (!b || still) return; const end = +b.dataset.n.replace(/\D/g, ''), t0 = performance.now(); const tick = (t) => { const k = Math.min(1, Math.max(0, t - t0) / 900); b.textContent = k < 1 ? fmt(end * (1 - (1 - k) ** 3)) : b.dataset.n; if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }), { threshold: .18 });
if (!still) { document.documentElement.classList.add('anim'); sheets.forEach((s) => io.observe(s)); }
let px = null; addEventListener('pointerdown', (e) => { px = S.site && !e.target.closest('a,button,input,select,label,canvas#scope,.fleet') ? e.clientX : null; }); addEventListener('pointermove', (e) => { if (px === null || !e.buttons) return; nudge((e.clientX - px) * .005); px = e.clientX; }); addEventListener('pointerup', () => { px = null; });

onChange((w) => { if (w === 'theme') studioTheme(); }); seen();
if (window.__test) window.__page = { S, testFrames, setStudio, seen, frame };
