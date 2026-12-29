// Fly by tilting the phone. Works from gravity, so it behaves the same held upright, flat or sideways
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = Math.PI / 180;
// Gravity as the screen sees it: x to the right, y up the screen, z out of the glass
export function gravity(beta, gamma, angle = 0) { const b = beta * R, g = gamma * R, x = -Math.cos(b) * Math.sin(g), y = Math.sin(b), z = Math.cos(b) * Math.cos(g), a = angle * R; return [x * Math.cos(a) + y * Math.sin(a), -x * Math.sin(a) + y * Math.cos(a), z]; }
// How far from the way it was first held: [turn, climb], each -1 to 1
export function steer(g, rest, full = 24) { const roll = (v) => Math.asin(clamp(-v[0], -1, 1)), lean = (v) => Math.atan2(v[2], v[1]), dead = (v) => Math.abs(v) < .07 ? 0 : (v - Math.sign(v) * .07) / .93; let p = lean(g) - lean(rest); p = Math.atan2(Math.sin(p), Math.cos(p)); return [dead(clamp((roll(g) - roll(rest)) / (full * R), -1, 1)), dead(clamp(p / (full * .8 * R), -1, 1))]; }
export const tilt = { on: false, live: false, x: 0, y: 0, rest: null,
  // Must be called from a tap: iPhones ask for permission
  async start() { const D = globalThis.DeviceOrientationEvent; if (!D || !matchMedia('(pointer:coarse)').matches) return false; try { if (D.requestPermission && await D.requestPermission() !== 'granted') return false; } catch { return false; } if (!this.on) { this.on = true; addEventListener('deviceorientation', this.hear); } this.zero(); return true; },
  stop() { this.on = this.live = false; this.x = this.y = 0; removeEventListener('deviceorientation', this.hear); }, zero() { this.rest = null; },
  hear: (e) => { if (e.beta == null || e.gamma == null) return; const g = gravity(e.beta, e.gamma, globalThis.screen?.orientation?.angle ?? globalThis.orientation ?? 0); tilt.rest ??= g; const [x, y] = steer(g, tilt.rest); tilt.live = true; tilt.x += (x - tilt.x) * .35; tilt.y += (y - tilt.y) * .35; } };
