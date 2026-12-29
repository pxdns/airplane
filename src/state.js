// Shared choices, remembered in this browser
import { byId } from './fleet.js';
export const $ = (id) => document.getElementById(id);
export const fmt = (n) => Math.round(n).toLocaleString('en-AU');
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const SETS = {
  'Long haul now': ['a388','b77w','a35k','b78x','a339','b748','b789','a359','b763','a346'], 'Jet age': ['comet','caravelle','b707','dc8','cv990','vc10','trident','b727','il62','tu104'],
  Propliners: ['trimotor','ju52','dc3','b307','dc4','connie','dc6','b377','dc7','viscount'], Supersonic: ['conc','tu144','sr71','xb70','b58','tu160','f15','mig25'], 'Record breakers': ['sr71','x15','conc','yf12','f4','f106','mig21','f104','fd2','x1'], Fighters: ['f22','f15','su27','f14','mig31','rafale','typhoon','f35','f16','mig25'], Bombers: ['b2','xb70','tu160','b1','b58','b52','vulcan','b47'], 'Cold War': ['mig21','f4','f104','f106','mig25','sr71','vulcan','b52','f86','b47'],
  'Three engines': ['b727','trident','tu154','l1011','dc10','md11','yak40','yak42','trislander','ju52'], Turboprops: ['q400','atr72','s2000','tu114','electra','il18','britannia','d328','f50','twotter'], '1903 to now': ['wright','trimotor','dc3','connie','comet','b707','b744','conc','a388','a21n'] };
export const S = { v: 2, sel: 'conc', gfx: 'auto', look: 'cine', blur: 'soft', snd: true, mode: 'story', route: 'sky', time: 'auto', dist: 5, call: 'Firefly 7', role: 'Airline captain', on: ['conc','sr71','f15','x15','f4','xb70','b744','a388','mig25','dc3'], site: true, hub: '' };
try { const old = JSON.parse(localStorage.getItem('firefly4') || localStorage.getItem('firefly3') || '{}'); if (!old.v) { delete old.mode; old.v = 2; } /* the story arrived later: show it once to people who were here before */ Object.assign(S, old, { site: true }); S.on = S.on.filter(byId); if (!byId(S.sel)) S.sel = 'conc'; if (!S.on.includes(S.sel)) S.on = [S.sel, ...S.on].slice(0, 10); } catch { /* first visit */ }
export const FIRST = ['conc','b744','a388','b707','connie','dc3','a359','b727','sr71','atr72']; try { if (!localStorage.getItem('firefly4') && S.on.length === 10 && FIRST.every((i) => S.on.includes(i))) S.on = ['conc','sr71','f15','x15','f4','xb70','b744','a388','mig25','dc3']; if (!S.on.includes(S.sel)) S.on[9] = S.sel; } catch { /* private mode */ }
export const save = () => { try { localStorage.setItem('firefly4', JSON.stringify(S)); } catch { /* private mode */ } };
const subs = []; export const onChange = (f) => subs.push(f);
export const changed = (what = 'grid') => { save(); subs.forEach((f) => f(what)); };
export function toggle(id) { if (S.on.includes(id)) { if (S.on.length > 1) { S.on = S.on.filter((i) => i !== id); if (S.sel === id) S.sel = S.on[0]; } } else { if (S.on.length >= 10) S.on.splice(S.on.findIndex((i) => i !== S.sel), 1); S.on.push(id); } changed(); }
export function fly(id) { if (!S.on.includes(id)) { if (S.on.length >= 10) S.on.splice(S.on.findIndex((i) => i !== S.sel), 1); S.on.push(id); } S.sel = id; changed(); }

// Theme: auto follows the device
const mq = matchMedia('(prefers-color-scheme:dark)'); export const themes = ['auto', 'light', 'dark']; let theme = 'auto'; try { theme = localStorage.getItem('firefly-theme') || 'auto'; } catch { /* */ }
export const isDark = () => (theme === 'auto' ? mq.matches : theme === 'dark'); export const getTheme = () => theme;
export function setTheme(t) { theme = t; try { t === 'auto' ? localStorage.removeItem('firefly-theme') : localStorage.setItem('firefly-theme', t); } catch { /* */ } applyTheme(); }
export function applyTheme() { document.documentElement.dataset.theme = isDark() ? 'dark' : 'light'; document.querySelector('meta[name=theme-color]').content = isDark() ? '#0e0f11' : '#f3f3ee'; subs.forEach((f) => f('theme')); }
mq.addEventListener('change', applyTheme);
export const isNight = () => (S.time === 'auto' ? isDark() : S.time === 'night');
