// Shared by every page: styles, theme switch, clock, current page in the menu
import './style.css';
import { $, applyTheme, setTheme, getTheme, themes, onChange } from './state.js';
export const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const paint = () => { const b = $('theme'); b.textContent = { auto: 'Auto', light: 'Light', dark: 'Dark' }[getTheme()]; b.setAttribute('aria-label', `Theme: ${getTheme()}. Change theme`); };
$('theme').addEventListener('click', () => { const flip = () => setTheme(themes[(themes.indexOf(getTheme()) + 1) % 3]); document.startViewTransition && !still ? document.startViewTransition(flip) : flip(); });
onChange((w) => { if (w === 'theme') paint(); }); applyTheme(); paint();
const here = location.pathname.split('/').pop().replace('.html', '') || 'index'; document.querySelectorAll('.bar nav a').forEach((a) => { if (a.getAttribute('href').includes(`/${here}.html`)) { a.setAttribute('aria-current', 'page'); a.parentNode.scrollLeft = a.offsetLeft - 60; } });
const clock = () => { const c = $('clockNow'); if (c) c.textContent = new Date().toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }); }; clock(); setInterval(clock, 10000);
