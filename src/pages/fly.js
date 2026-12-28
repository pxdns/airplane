import '../common.js';
import { byId } from '../fleet.js';
import { S, $, save, onChange, changed } from '../state.js';
import { setStudio, theme as studioTheme, testFrames } from '../studio.js';

import { sound } from '../sound.js';
import { picker, rivals } from '../picker.js';

picker($('pick')); rivals($('rivals')); const form = $('pass'); $('call').value = S.call; for (const k of ['mode', 'route', 'time', 'dist']) form.elements[k].value = String(S[k]); $('role').value = S.role; if (!$('role').value) $('role').selectedIndex = 0;
const pass = () => { const p = byId(S.sel); $('stub').textContent = `${S.role}, ${p.name}, against ${S.on.length - 1} ${S.on.length === 2 ? 'other' : 'others'}.`; }; pass(); onChange((w) => { if (w === 'grid') { pass(); setStudio(S.sel, 'board'); } if (w === 'theme') studioTheme(); });
form.addEventListener('input', () => { S.call = $('call').value.trim() || 'Firefly 7'; S.role = $('role').value; for (const k of ['mode', 'route', 'time']) S[k] = form.elements[k].value; S.dist = +form.elements.dist.value; save(); pass(); });

// Take off: the race engine and its world load only now
let enter = null, going = false; const bootEl = $('boot');
form.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault(); });
form.addEventListener('submit', async (e) => { e.preventDefault(); if (going) return; going = true; sound.turn(S.snd); const y = scrollY; try { if (!enter) { bootEl.hidden = false; const { boot } = await import('../race.js'); enter = await boot({ tell: (t, k) => { $('bootT').textContent = t; $('bootL').style.transform = `scaleX(${k})`; }, exit: () => { document.body.classList.remove('racing'); $('site').hidden = false; $('studio').hidden = false; for (const k of ['mode', 'route', 'time', 'dist']) form.elements[k].value = String(S[k]); changed(); scrollTo({ top: y, behavior: 'instant' }); changed('site'); } }); } $('site').hidden = true; $('studio').hidden = true; document.body.classList.add('racing'); await enter(); } catch (err) { console.error(err); S.site = true; $('site').hidden = false; $('studio').hidden = false; $('hud').hidden = true; document.body.classList.remove('racing'); $('stub').textContent = 'This device could not start the 3D race. A recent version of Chrome, Edge, Safari or Firefox should work.'; } finally { bootEl.hidden = true; going = false; } });

setStudio(S.sel, 'board'); if (window.__test) window.__page = { S, testFrames, setStudio, seen: () => {} };
