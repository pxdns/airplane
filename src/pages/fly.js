import '../common.js';
import { byId } from '../fleet.js';
import { S, $, save, onChange, changed } from '../state.js';
import { setStudio, theme as studioTheme, testFrames } from '../studio.js';

import { sound } from '../sound.js';
import { tilt } from '../tilt.js';
import { picker, rivals } from '../picker.js';

import { fromLink, toLink } from '../challenge.js';
const dare = fromLink(location.search, byId); if (dare) { Object.assign(S, dare.set); save(); }
picker($('pick')); rivals($('rivals')); const form = $('pass'); $('call').value = S.call; for (const k of ['mode', 'route', 'time', 'dist']) form.elements[k].value = String(S[k]); $('role').value = S.role; if (!$('role').value) $('role').selectedIndex = 0;
const pass = () => { const p = byId(S.sel); $('stub').textContent = S.mode === 'story' ? `${S.role}, ${p.name}. The Long Valley.` : S.mode === 'explore' ? `${S.role}, ${p.name}, free flight.` : S.mode === 'fight' ? `${S.role}, ${p.name}, guns loaded.` : `${S.role}, ${p.name}, against ${S.on.length - 1} ${S.on.length === 2 ? 'other' : 'others'}.`; }; pass(); onChange((w) => { if (w === 'grid') { pass(); setStudio(S.sel, 'board'); } if (w === 'theme') studioTheme(); });
form.addEventListener('input', () => { S.call = $('call').value.trim() || 'Firefly 7'; S.role = $('role').value; for (const k of ['mode', 'route', 'time']) S[k] = form.elements[k].value; S.dist = +form.elements.dist.value; save(); pass(); });

// Take off: the race engine and its world load only now
let enter = null, going = false; const bootEl = $('boot');
form.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault(); });
form.addEventListener('submit', async (e) => { e.preventDefault(); if (going) return; going = true; if (S.tilt !== false) tilt.start(); sound.turn(S.snd); const y = scrollY; try { if (!enter) { bootEl.hidden = false; const mod = await import('../race.js'); mod.target(dare?.beat); enter = await mod.boot({ tell: (t, k) => { $('bootT').textContent = t; $('bootL').style.transform = `scaleX(${k})`; }, exit: () => { document.body.classList.remove('racing'); $('site').hidden = false; $('studio').hidden = false; for (const k of ['mode', 'route', 'time', 'dist']) form.elements[k].value = String(S[k]); changed(); scrollTo({ top: y, behavior: 'instant' }); changed('site'); } }); } $('site').hidden = true; $('studio').hidden = true; document.body.classList.add('racing'); await enter(); } catch (err) { console.error(err); S.site = true; $('site').hidden = false; $('studio').hidden = false; $('hud').hidden = true; document.body.classList.remove('racing'); $('stub').textContent = 'This device could not start the 3D race. A recent version of Chrome, Edge, Safari or Firefox should work.'; } finally { bootEl.hidden = true; going = false; } });

setStudio(S.sel, 'board'); if (window.__test) window.__page = { S, testFrames, setStudio, seen: () => {} };

if (dare?.beat) { $('dare').hidden = false; $('dare').textContent = `${dare.beat.by} flew this race in ${dare.beat.time.toFixed(2)} s. Your turn.`; }
$('link').addEventListener('click', async () => { const url = toLink(S, location.origin + location.pathname); try { await navigator.clipboard.writeText(url); $('link').textContent = 'Link copied'; setTimeout(() => { $('link').textContent = 'Copy a link to this race'; }, 2500); } catch { prompt('Copy this link', url); } });
