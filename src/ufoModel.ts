/** The two wrecks: a fresh one at the end of its furrow on the airfield, an old one standing on its rim in the forest. Frame of each site: x right, y forward, z above the ground in the middle. */
import * as THREE from 'three'
import { skin, type Look } from './carModel'
import { Builder } from './shapes'
import { stick, wallSticker } from './stickers'
import { rng } from './textures'
import { CRAFT, PROFILE, type Site, type Ufos } from './ufo'
import type { World } from './world'

const MATTE = [0, 0.3, 0, 0], PAINT = [1, 0, 0, 0], GLASS = [2, 0, 0, 0], METAL = [0, 2.4, -1, 0], SOIL = [0, 0, 0, 0], glow = (k: number) => [10, k, 0, 0]
const DARK = [26, 30, 32], GREEN = [96, 255, 150], EARTH = [92, 76, 60], WOOD = [124, 88, 64], PALE = [214, 178, 122], WHITE = [236, 236, 230], RED = [196, 44, 34]
const PANELS = 20, SUB = 4, hash = (n: number) => { const q = Math.sin(n * 127.1 + 11.7) * 43758.5453; return q - Math.floor(q) }
/** angles of the edges of the plates, with a narrow joint after each */
const TURNS = (() => { const a: number[] = []; for (let p = 0; p < PANELS; p++) for (let k = 0; k < SUB; k++) a.push((p + 0.012 + k / (SUB - 1) * 0.976) / PANELS * Math.PI * 2); a.push(a[0] + Math.PI * 2); return a })()
const around = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

/** Both shells of the saucer; `keep` leaves pieces out, `face` colours a plate. Scaled by `k`. */
function hull(k: number, keep: (a: number, r: number, n: number) => boolean, face: (n: number, c: number[]) => Look) {
  const b = new Builder(), p = PROFILE.map(([r, z]) => TURNS.map(a => [r * Math.cos(a) * k, r * Math.sin(a) * k, z * k])), joint = (i: number) => PROFILE[i + 1][0] - PROFILE[i][0] > -0.05 && PROFILE[i + 1][0] - PROFILE[i][0] < 0.05 && Math.abs(PROFILE[i][0] - 5.15) > 0.1
  skin(b, p, (c, i, j) => { const r = Math.hypot(c[0], c[1]) / k, a = Math.atan2(c[1], c[0]), n = i * 31 + Math.floor(j / SUB) * 7; if (!keep(a, r, i * 91 + j)) return null; return joint(i) || j % SUB === SUB - 1 ? { col: DARK, info: MATTE } : face(n, c) }, true)
  return b
}
function dome(k: number, keep: (a: number, e: number, n: number) => boolean, col: number[]) {
  const b = new Builder(), E = 8, S = 28, p = Array.from({ length: E + 1 }, (_, i) => Array.from({ length: S + 1 }, (_, j) => { const e = Math.min(1.55, i / E * Math.PI / 2), a = j / S * Math.PI * 2; return [Math.cos(e) * Math.cos(a) * CRAFT.dome * k, Math.cos(e) * Math.sin(a) * CRAFT.dome * k, (0.92 + Math.sin(e) * 1.2) * k] }))
  skin(b, p, (c, i, j) => keep(Math.atan2(c[1], c[0]), i, i * 57 + j) ? { col: j % 7 === 0 || i === 0 ? [92, 100, 104] : col, info: j % 7 === 0 || i === 0 ? PAINT : GLASS } : null, true); return b
}
const disc = (b: Builder, r: number, z: number, col: number[], info: number[], x = 0, y = 0) => b.tube([x, y, z - 0.02], [x, y, z], r, r, col, info, 24)
/** A pole, a ball, a lamp: what hangs out of torn plates. */
function guts(b: Builder, a: number, w: number, r: number, k: number, seed: number) {
  const R = rng(seed); for (let n = 0; n < 9; n++) { const t = a + (n / 8 - 0.5) * w * 2, c = Math.cos(t), s = Math.sin(t), l = (0.5 + 1.1 * R()) * k; b.tube([c * r, s * r, (R() - 0.5) * 0.3 * k], [c * (r + l), s * (r + l), (R() - 0.7) * 0.5 * k], 0.05 * k, 0.03 * k, n % 3 ? [84, 90, 92] : [60, 66, 70], METAL, 6) }
  for (let n = 0; n < 7; n++) { let q = [Math.cos(a + (R() - 0.5) * w * 1.6) * r, Math.sin(a + (R() - 0.5) * w * 1.6) * r, 0]; const col = [[196, 52, 40], [40, 120, 90], [214, 170, 50]][n % 3]; for (let m = 0; m < 5; m++) { const g = [q[0] + Math.cos(a) * 0.3 * k + (R() - 0.5) * 0.25, q[1] + Math.sin(a) * 0.3 * k + (R() - 0.5) * 0.25, q[2] - 0.05 * m - 0.1 * R()]; b.tube(q, g, 0.018, 0.018, col, MATTE, 5, false); q = g } }
}

type Ground = (u: number, v: number) => number
/** Fresh: silver, torn open behind, glass broken, the pilot gone. */
function fresh() {
  const back = -Math.PI / 2, torn = (a: number, r: number, n: number) => around(a, back) < 0.36 + 0.13 * hash(n * 0.37) && r > 3.2 + 0.7 * hash(n)
  const b = hull(1, (a, r, n) => !torn(a, r, n), (n, c) => { const s = 1 - 0.55 * Math.max(0, 1 - Math.hypot(c[0], c[1] + 5) / 3.4), m = Math.max(0, Math.min(1, (c[1] - 2.9 + 0.8 * hash(n)) / 1.6)) * 0.85, t = 112 + 22 * hash(n); return { col: [t * 0.95, t, t * 1.03].map((q, k) => (q * (1 - m) + EARTH[k] * m) * s), info: m > 0.5 ? MATTE : PAINT } })
  b.put(dome(1, (a, e, n) => !(around(a, 1.1) < 0.75 + 0.35 * hash(n) && e > 0 && e < 6), [20, 32, 34])); guts(b, back, 0.34, 3.1, 1, 5); disc(b, 3.3, 0.02, [40, 44, 46], MATTE)
  // what is left inside: a floor, a desk with green writing, a very small seat
  disc(b, 1.7, 0.95, [46, 52, 54], MATTE); b.box([0.1, 0.95, 1.22], [0.62, 0.16, 0.26], [58, 64, 66], PAINT).quad([[-0.46, 0.78, 1.3], [0.66, 0.78, 1.3], [0.66, 0.98, 1.5], [-0.46, 0.98, 1.5]], GREEN, glow(0.8)).box([0.12, 0.1, 1.12], [0.2, 0.2, 0.05], [170, 70, 40], MATTE).box([0.12, -0.12, 1.36], [0.2, 0.04, 0.24], [170, 70, 40], MATTE).tube([0.12, 0.1, 0.95], [0.12, 0.1, 1.1], 0.05, 0.05, DARK, METAL, 8)
  stick(b, 'glyphs', [[-4.35, 1.15, 0.5], [-4.35, -1.15, 0.5], [-3.5, -1.0, 0.64], [-3.5, 1.0, 0.64]]); stick(b, 'glyphs', [[4.35, -1.15, 0.5], [4.35, 1.15, 0.5], [3.5, 1.0, 0.64], [3.5, -1.0, 0.64]]); return b
}
/** Lamps along the rim in three groups that take turns; some have burnt out. */
const rim = (k: number, group: number) => { const b = new Builder(); for (let n = group; n < 24; n += 3) { const a = (n + 0.5) / 24 * Math.PI * 2; if (hash(n * 3.3) < 0.2 || around(a, -Math.PI / 2) < 0.6) continue; b.ball([Math.cos(a) * 4.97 * k, Math.sin(a) * 4.97 * k, 0.22 * k], [0.1 * k, 0.1 * k, 0.07 * k], GREEN, glow(1.3), 8) } return b }

/** Torn earth, splinters of the hull, a leg that came off, the tape and the sign of the Institute. */
function furrow(g: Ground, long: number) {
  const b = new Builder(), N = 78, X = [-3.3, -2.5, -1.9, -1.3, -0.5, 0.5, 1.3, 1.9, 2.5, 3.3], H = [-0.06, 0.2, 0.42, 0.14, 0.02, 0.02, 0.14, 0.42, 0.2, -0.06]
  const rows = Array.from({ length: N + 1 }, (_, i) => { const t = i / N, v = -long + (long - 2) * t, w = 0.42 + 0.5 * t, e = Math.min(1, t * 6) * (0.55 + 0.7 * t); return X.map((x, j) => { const u = x * w + (hash(i * 13 + j) - 0.5) * 0.3, edge = j === 0 || j === X.length - 1; return [u, v + (hash(i * 7 + j * 3) - 0.5) * 0.3, g(u, v) + (edge ? -0.06 : 0.025 + H[j] * e * (0.6 + 0.8 * hash(i * 5 + j * 11)))] }) })
  skin(b, rows, (_, i, j) => { const k = 0.88 + 0.1 * hash(i * 17 + j * 5) - (j > 2 && j < 6 ? 0.16 : 0); return { col: EARTH.map(q => q * k), info: SOIL } }, true)
  const ring = Array.from({ length: 5 }, (_, i) => Array.from({ length: 61 }, (_, j) => { const a = -0.35 + j / 60 * (Math.PI + 0.7), mid = Math.max(0, Math.sin(a)) ** 2 * Math.max(0, 1 - Math.abs(Math.cos(a)) * 1.35), r = 4.3 + i * 0.62 + 0.25 * hash(j * 3 + i), u = Math.cos(a) * r, v = Math.sin(a) * r; return [u, v, g(u, v) + [0.1, 0.3, 0.36, 0.16, -0.08][i] * (0.7 + 1.9 * mid) * (0.75 + 0.5 * hash(i * 31 + j))] }))
  skin(b, ring, (_, i, j) => ({ col: EARTH.map(q => q * (0.86 + 0.1 * hash(i * 23 + j))), info: SOIL }))
  for (let k = 0; k < 60; k++) { const t = hash(k), s = hash(k * 3.1) < 0.5 ? -1 : 1, v = -long * t + 2, u = s * (1.6 + 2.6 * hash(k * 1.7)), r = 0.07 + 0.17 * hash(k * 2.3); b.ball([u, v, g(u, v) + r * 0.4], [r * 1.2, r, r * 0.7], EARTH.map(q => q * (0.6 + 0.5 * hash(k * 5))), SOIL, 6) }
  for (let k = 0; k < 17; k++) { const v = -long + 4 + hash(k * 4.4) * (long - 10), u = (hash(k * 9.1) - 0.5) * 7, r = 0.18 + 0.5 * hash(k * 6.2), a = hash(k) * 6.28, c = Math.cos(a) * r, s = Math.sin(a) * r, z = g(u, v) + 0.12; b.quad([[u - c, v - s, z - 0.04], [u + s * 0.7, v - c * 0.7, z + 0.1], [u + c, v + s, z + r * 0.7], [u - s * 0.4, v + c * 0.5, z + 0.16]], [156, 164, 170], PAINT) }
  { const u = 4.6, v = -9, z = g(u, v); b.tube([u, v, z], [u + 0.5, v - 0.4, z + 1.5], 0.06, 0.05, [150, 156, 160], PAINT, 8).tube([u + 0.5, v - 0.4, z + 1.5], [u + 0.62, v - 0.45, z + 1.58], 0.42, 0.42, [120, 128, 132], PAINT, 16) }
  for (const [u, v, h, s] of [[-6.95, 27.2, 0.9, 1], [-6.85, 28.6, 0.6, -1]]) stump(b, u * 0 + s * 0.4, -long + 5 + s * 0.8, g(s * 0.4, -long + 5 + s * 0.8), h, 0.13, 4 * v)
  // tape on stakes; one length has been torn off by whoever came to look
  const P = Array.from({ length: 9 }, (_, k) => { const a = -0.9 + k / 8 * (Math.PI + 1.8), r = 9.6 + 0.8 * hash(k * 7); return [Math.cos(a) * r, Math.sin(a) * r] }); P.forEach(([u, v], k) => { const z = g(u, v); b.tube([u, v, z - 0.1], [u + (hash(k) - 0.5) * 0.14, v, z + 1.15], 0.022, 0.02, [214, 210, 200], MATTE, 6) })
  for (let k = 0; k < 8; k++) { if (k === 3 || k === 6) continue; const [a, c] = P[k], [d, e] = P[k + 1], M = 22, at = (t: number) => { const u = a + (d - a) * t, v = c + (e - c) * t; return [u, v, g(u, v) + 1.06 - 0.34 * (1 - (2 * t - 1) ** 2)] }; for (let m = 0; m < M; m++) { const p = at(m / M), q = at((m + 1) / M); b.quad([p, q, [q[0], q[1], q[2] + 0.075], [p[0], p[1], p[2] + 0.075]], m % 2 ? RED : WHITE, MATTE) } }
  { const [a, c] = P[3], M = 14; for (let m = 0; m < M; m++) { const at = (t: number) => { const u = a - t * 2.1, v = c + Math.sin(t * 5) * 0.3 + t * 0.8; return [u, v, g(u, v) + Math.max(0.03, 1.05 - t * 3)] }, p = at(m / M), q = at((m + 1) / M); b.quad([p, q, [q[0], q[1] + 0.07, q[2] + 0.02], [p[0], p[1] + 0.07, p[2] + 0.02]], m % 2 ? RED : WHITE, MATTE) } }
  { const q = new Builder(); for (const s of [-0.62, 0.62]) q.tube([s, 0.03, -0.1], [s, 0.03, 1.95], 0.03, 0.03, [150, 152, 150], METAL, 8); q.box([0, 0, 1.42], [0.78, 0.018, 0.57], [70, 72, 74], MATTE); wallSticker(q, 'balloon', 0, -0.022, 1.42, 1.54); b.put(q, 0.6, 9.4, g(0.6, 9.4), Math.PI - 0.12) }
  // a watchman was here: his chair, his flask, no watchman
  { const q = new Builder(); for (const s of [-1, 1]) q.tube([s * 0.22, -0.2, 0], [s * 0.22, 0.2, 0.44], 0.014, 0.014, [170, 172, 174], METAL, 6).tube([s * 0.22, 0.2, 0], [s * 0.22, -0.22, 0.86], 0.014, 0.014, [170, 172, 174], METAL, 6); q.box([0, 0, 0.43], [0.22, 0.2, 0.014], [52, 96, 74], MATTE).box([0, -0.2, 0.74], [0.22, 0.012, 0.11], [52, 96, 74], MATTE); b.put(q, 2.9, 10.1, g(2.9, 10.1), 2.2); const z = g(2.3, 10.3); b.tube([2.3, 10.3, z], [2.3, 10.3, z + 0.27], 0.045, 0.045, [150, 34, 30], PAINT, 10).tube([2.3, 10.3, z + 0.27], [2.3, 10.3, z + 0.34], 0.04, 0.034, [210, 210, 206], METAL, 10) }
  return b
}
/** Small wet prints, three toes each, that walk off towards the forest; `dx`, `dy`: the way there. */
function prints(g: Ground, dx: number, dy: number) {
  const b = new Builder(); for (let k = 0; k < 92; k++) { const d = 6.4 + k * 0.46, s = k % 2 ? 1 : -1, sway = Math.sin(d * 0.21) * 1.1, u = dx * d - dy * (sway + s * 0.1), v = dy * d + dx * (sway + s * 0.1), z = g(u, v) + 0.035, fade = 0.5 * (1 - k / 110), at = (f: number, r: number): number[] => [u + dx * f - dy * r, v + dy * f + dx * r, z], spot = (f: number, r: number, l: number, w: number, t = 0) => b.quad([at(f - l, r - w * 0.5), at(f, r - w + t), at(f + l, r + t * 2), at(f, r + w + t)], GREEN, glow(fade)); spot(0, 0, 0.085, 0.06); for (const t of [-1, 0, 1]) spot(0.13, t * 0.05, 0.05, 0.02, t * 0.02) }
  return b
}
/** Snapped pine: splinters on top, resin yellow inside. */
function stump(b: Builder, x: number, y: number, z: number, h: number, r: number, seed: number) {
  b.tube([x, y, z - 0.2], [x, y, z + h], r * 1.15, r, WOOD, MATTE, 12, false); disc(b, r * 0.96, z + h - 0.03, PALE, MATTE, x, y); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28, q = 0.55 * r, l = r * (0.7 + 2.6 * hash(seed + k)), c = Math.cos(a) * q, s = Math.sin(a) * q; b.tube([x + c, y + s, z + h - 0.05], [x + c * 1.3, y + s * 1.3, z + h + l], r * 0.3, 0.004, k % 3 ? PALE : WOOD, MATTE, 5, false) }
}
const trunk = (b: Builder, g: Ground, [u, v]: number[], [p, q]: number[], r: number, up = 0) => { const a = [u, v, g(u, v) + r + up], c = [p, q, g(p, q) + r * 0.5]; b.tube(a, c, r, r * 0.5, WOOD, MATTE, 12); for (let k = 0; k < 8; k++) { const t = 0.35 + k * 0.08, m = a.map((x, n) => x + (c[n] - x) * t), an = k * 2.4; b.tube(m, [m[0] + Math.cos(an) * 0.7, m[1] + Math.sin(an) * 0.4, m[2] + 0.5 * Math.abs(Math.sin(an * 1.3)) + 0.1], r * 0.16, 0.01, [120, 84, 58], MATTE, 5, false) } }

const K = 0.82, LEAN = 1.12, MIDDLE = 2.75
/** Old: green and brown, half of it gone, and somebody tried to sell it. */
function old() {
  const gone = (a: number, r: number, n: number) => around(a, 2.2) < 0.62 + 0.16 * hash(n * 0.37) && r > 2.2 + 0.8 * hash(n)
  const b = hull(K, (a, r, n) => !gone(a, r, n), (n, c) => rusty(n, c)); b.put(dome(K, (_, e, n) => !(hash(n) < 0.16 && e > 1), [30, 40, 36])); guts(b, 2.2, 0.6, 2.1 * K, K, 9); disc(b, 2.4 * K, 0.02, [36, 40, 38], MATTE); disc(b, 1.6 * K, 0.94 * K, [30, 34, 32], MATTE)
  for (let m = 0; m < 46; m++) { const a = 1.2 + hash(m) * 5.1, r = 1.9 + 3.1 * Math.sqrt(hash(m * 2.7)), s = 0.16 + 0.42 * hash(m * 4.1); if (gone(a, r + s, m) || a > 2.75 && a < 3.53 && r > 2.3) continue; const x = Math.cos(a) * r * K, y = Math.sin(a) * r * K, z = (r < 4.8 ? 0.95 - (r - 1.75) * 0.235 : 0.2) * K; for (let e = 0; e < 3; e++) b.ball([x + (hash(m + e * 9) - 0.5) * s * 1.3, y + (hash(m * 3 + e) - 0.5) * s * 1.6, z], [s * (0.5 + 0.5 * hash(m * e + 2)), s * 0.7, 0.025 + 0.03 * hash(m + e)], [62 + 14 * hash(m * 5 + e), 74 + 12 * hash(m), 44], SOIL, 9) }
  stick(b, 'sale', [[-2.15, 1.45, 0.72], [-2.15, -1.45, 0.72], [-2.96, -1.45, 0.56], [-2.96, 1.45, 0.56]].map(([x, y, z]) => [x, -y, z + 0.06])); return b
}
/** Moss grows on what looks up, rust runs on the rest. `c[0]` points down the slope of the standing disc. */
function rusty(n: number, c: number[]): Look { const t = 88 + 16 * hash(n), k = Math.max(0, Math.min(0.75, Math.sin(c[1] * 1.3 + 1) * 0.35 + Math.sin(c[0] * 1.9 + c[1]) * 0.35 + (hash(n * 3.7) < 0.12 ? 0.5 : 0))); return { col: [[t * 0.92, 112], [t, 86], [t * 0.95, 66]].map(([a, b]) => a + (b - a) * k), info: [0, 1.4 - k, 0, 0] } }

/** The glade around it: the torn off quarter, snapped pines, and the corner where somebody watches television. */
function glade(g: Ground) {
  const b = new Builder(), piece = hull(K, (a, r, n) => around(a, 0) < 0.5 + 0.12 * hash(n) && r > 2.4 + 0.5 * hash(n * 3), (n, c) => rusty(n, [c[0] - 4, c[1]])); const q = new Builder(); q.put(piece, -3.6, 0, 0); for (const v of q.v) { const y = v[1], z = v[2]; v[1] = y * 0.97 - z * 0.24; v[2] = y * 0.24 + z * 0.97 } b.put(q, -4.6, 3.9, g(-4.6, 3.9) + 0.42, 2.3)
  stump(b, 2.6, 6.1, g(2.6, 6.1), 3.4, 0.31, 3); trunk(b, g, [3.3, 6.6], [12.8, 9.1], 0.3); stump(b, -2.9, -6.6, g(-2.9, -6.6), 2.1, 0.27, 21); trunk(b, g, [-2.9, -6.2], [-9.4, 2.2], 0.25, 0.1); stump(b, 0.4, -7.4, g(0.4, -7.4), 4.6, 0.29, 33)
  for (let k = 0; k < 34; k++) { const a = k / 34 * 6.28, u = 0.6 + Math.cos(a) * (1.1 + 0.7 * hash(k)), v = Math.sin(a) * (3.4 + 0.8 * hash(k * 2)), r = 0.25 + 0.35 * hash(k * 3); b.ball([u, v, g(u, v) + 0.02], [r * 1.5, r * 1.3, r * 0.6], k % 3 ? [72, 86, 48] : [80, 68, 54], SOIL, 7) }
  // television on a crate, wired to the wreck; a stool for somebody short; orange soda
  const x = 5.6, y = -3.4, z = g(x, y); b.box([x, y, z + 0.22], [0.36, 0.26, 0.22], [156, 116, 74], MATTE).box([x, y, z + 0.7], [0.3, 0.24, 0.25], [96, 62, 40], PAINT).box([x - 0.306, y - 0.04, z + 0.71], [0.008, 0.17, 0.18], DARK, GLASS).tube([x, y, z + 0.95], [x - 0.12, y + 0.22, z + 1.75], 0.008, 0.004, [180, 184, 186], METAL, 5).tube([x, y, z + 0.95], [x - 0.05, y - 0.25, z + 1.7], 0.008, 0.004, [180, 184, 186], METAL, 5)
  let p = [x + 0.3, y, z + 0.6]; for (let k = 1; k <= 16; k++) { const t = k / 16, u = x + 0.3 - (x - 0.9) * t + Math.sin(t * 6.28) * 0.3, v = y + (y * -0.45) * t + Math.sin(t * 9) * 0.25, q = [u, v, t < 0.85 ? g(u, v) + 0.03 : g(u, v) + (t - 0.85) * 7]; b.tube(p, q, 0.016, 0.016, [30, 30, 32], MATTE, 5, false); p = q }
  const sx = x - 1.5, sz = g(sx, y); b.tube([sx, y, sz], [sx, y, sz + 0.24], 0.17, 0.15, [156, 110, 70], MATTE, 10); for (const [u, v, down] of [[sx + 0.1, y + 0.42, 0], [sx - 0.2, y + 0.5, 0], [sx + 0.35, y + 0.6, 1]]) { const h = g(u, v); if (down) b.tube([u, v, h + 0.035], [u + 0.2, v + 0.1, h + 0.035], 0.035, 0.014, [236, 128, 30], GLASS, 8); else b.tube([u, v, h], [u, v, h + 0.16], 0.035, 0.035, [236, 128, 30], GLASS, 8).tube([u, v, h + 0.16], [u, v, h + 0.25], 0.03, 0.012, [236, 128, 30], GLASS, 8) }
  return b
}

/** Knee-high to a biker, big head, black eyes, and a black track suit with white stripes. Faces +y. */
export function small() {
  const b = new Builder(), skinned = [146, 160, 138], BLACK = [24, 25, 28], CLOTH = [0, 0, -1, 0]
  b.ball([0, 0.02, 0.97], [0.185, 0.175, 0.215], skinned, MATTE, 16).ball([0, 0.05, 0.84], [0.1, 0.1, 0.11], skinned, MATTE, 12); for (const s of [-1, 1]) b.ball([s * 0.085, 0.155, 0.955], [0.066, 0.036, 0.05], [8, 10, 10], GLASS, 12)
  b.box([0, 0.15, 0.815], [0.028, 0.006, 0.004], [60, 66, 58], MATTE).tube([0, 0, 0.68], [0, 0, 0.8], 0.035, 0.03, skinned, MATTE, 8).tube([0, 0, 0.36], [0, 0, 0.7], 0.1, 0.085, BLACK, CLOTH, 12).tube([0, 0.086, 0.4], [0, 0.072, 0.69], 0.006, 0.006, [200, 202, 204], METAL, 4)
  for (const s of [-1, 1]) { b.tube([s * 0.05, 0, 0.4], [s * 0.065, 0, 0.06], 0.052, 0.04, BLACK, CLOTH, 8).ball([s * 0.067, 0.05, 0.035], [0.045, 0.09, 0.035], WHITE, MATTE, 8); for (const o of [-0.02, 0.005, 0.03]) b.tube([s * 0.098, o, 0.4], [s * 0.102, o, 0.08], 0.005, 0.005, WHITE, CLOTH, 4) }
  // one hand on the trunk, the other hanging
  for (const [s, e, h] of [[-1, [-0.24, 0.12, 0.62], [-0.3, 0.28, 0.72]], [1, [0.17, 0.02, 0.5], [0.17, 0.08, 0.33]]] as [number, number[], number[]][]) { b.tube([s * 0.095, 0, 0.67], e, 0.036, 0.03, BLACK, CLOTH, 8).tube(e, h, 0.03, 0.026, BLACK, CLOTH, 8); for (const f of [-0.03, 0, 0.03]) b.tube(h, [h[0] + f * 1.5, h[1] + 0.07, h[2] + (s < 0 ? 0.07 : -0.08)], 0.011, 0.008, skinned, MATTE, 5) }
  return b
}

export function ufoModel(ufos: Ufos, world: World, mat: THREE.Material, depth: THREE.Material) {
  const group = new THREE.Group(), shadow = new THREE.Group(), [f, w] = ufos.sites, near: THREE.Group[] = []
  const place = (p: Site) => { const g = new THREE.Group(), s = new THREE.Group(); for (const q of [g, s]) { q.position.set(p.x, p.y, p.z); q.rotation.z = p.heading } group.add(g); shadow.add(s); near.push(g, s); return [g, s] }
  const add = (b: Builder, [g, s]: THREE.Object3D[], cast = true) => { const geo = b.build(), m = new THREE.Mesh(geo, mat); g.add(m); if (cast) s.add(new THREE.Mesh(geo, depth)); return m }
  const ground = (p: Site): Ground => { const s = Math.sin(p.heading), c = Math.cos(p.heading); return (u, v) => world.ground(p.x + u * c - v * s, p.y + u * s + v * c) - p.z }
  const tilted = (o: THREE.Object3D[], turn: (g: THREE.Object3D) => void) => o.map(q => { const g = new THREE.Group(); turn(g); q.add(g); return g })

  const field = place(f), [fx, fy] = ufos.plan.field.from, craft = tilted(field, g => { g.position.z = CRAFT.up; g.rotation.x = -CRAFT.tilt }), gf = ground(f); add(fresh(), craft); const lamps = [0, 1, 2].map(k => add(rim(1, k), craft, false)); add(furrow(gf, Math.hypot(fx - f.x, fy - f.y)), field)
  { const dx = w.x - f.x, dy = w.y - f.y, d = Math.hypot(dx, dy), s = Math.sin(f.heading), c = Math.cos(f.heading); add(prints(gf, (dx * c + dy * s) / d, (-dx * s + dy * c) / d), field, false) }
  const wood = place(w), wreck = tilted(wood, g => { g.position.z = MIDDLE; g.rotation.y = LEAN }); add(old(), wreck); const embers = add(rim(K, 1), wreck, false); add(glade(ground(w)), wood)
  const screen = (() => { const x = 5.6 - 0.318, y = -3.44, z = ground(w)(5.6, -3.4) + 0.71, b = new Builder(); b.quad([[x, y + 0.155, z - 0.16], [x, y - 0.155, z - 0.16], [x, y - 0.155, z + 0.16], [x, y + 0.155, z + 0.16]], [150, 190, 235], glow(0.9)); return add(b, wood, false) })()
  const him = new THREE.Group(), his = new THREE.Group(); group.add(him); shadow.add(his); add(small(), [him, his])
  return {
    group, shadow,
    draw(eye: { x: number; y: number }, t: number) {
      const d = [f, w].map(p => Math.hypot(p.x - eye.x, p.y - eye.y)); for (const k of [0, 1]) { near[k * 2].visible = d[k] < (k ? 130 : 330); near[k * 2 + 1].visible = d[k] < 110 }
      const weak = Math.sin(t * 0.7) + Math.sin(t * 1.9) > -0.9; lamps.forEach((m, k) => { m.visible = weak && Math.floor(t * 3.2) % 3 === k }); embers.visible = hash(Math.floor(t * 9)) < 0.5 && Math.sin(t * 0.5) > -0.2; screen.visible = hash(Math.floor(t * 13)) > 0.14
      const q = ufos.small; him.visible = his.visible = q.here && d[1] < 70; for (const o of [him, his]) { o.position.set(q.x, q.y, q.z); o.rotation.set(0, (1 - q.out) * 0.1, q.heading) }
    },
  }
}
