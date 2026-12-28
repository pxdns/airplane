// Shared choices, remembered in this browser
import { byId } from './fleet.js';
export const $ = (id) => document.getElementById(id);
export const fmt = (n) => Math.round(n).toLocaleString('en-AU');
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const SETS = {
  'Long haul now': ['a388','b77w','a35k','b78x','a339','b748','b789','a359','b763','a346'], 'Jet age': ['comet','caravelle','b707','dc8','cv990','vc10','trident','b727','il62','tu104'],
  Propliners: ['trimotor','ju52','dc3','b307','dc4','connie','dc6','b377','dc7','viscount'], Supersonic: ['conc','tu144','sr71','x15','f16'],
  'Three engines': ['b727','trident','tu154','l1011','dc10','md11','yak40','yak42','trislander','ju52'], Turboprops: ['q400','atr72','s2000','tu114','electra','il18','britannia','d328','f50','twotter'], '1903 to now': ['wright','trimotor','dc3','connie','comet','b707','b744','conc','a388','a21n'] };
export const S = { sel: 'conc', mode: 'close', route: 'sky', time: 'auto', dist: 5, call: 'Firefly 7', role: 'Airline captain', on: ['conc','b744','a388','b707','connie','dc3','a359','b727','sr71','atr72'], site: true, hub: '' };
try { Object.assign(S, JSON.parse(localStorage.getItem('firefly3') || '{}'), { site: true }); S.on = S.on.filter(byId); if (!byId(S.sel)) S.sel = 'conc'; if (!S.on.includes(S.sel)) S.on = [S.sel, ...S.on].slice(0, 10); } catch { /* first visit */ }
export const save = () => { try { localStorage.setItem('firefly3', JSON.stringify(S)); } catch { /* private mode */ } };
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
