import '../common.js';
import { hangar } from '../hangar.js';
import { $ } from '../state.js';
hangar($('hang1'), { page: true, done: () => { location.href = './fly.html'; } });
