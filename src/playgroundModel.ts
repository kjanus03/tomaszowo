/** Draws the playground: bent pipes under many coats of paint, tyres, sand, and a wooden castle. */
import * as THREE from 'three'
import type { World } from './world'
import { along, BAR, CHAIN, type Empty, type Playground, RIM, SEATS } from './playground'
import { material, type Uniforms } from './scene'
import { SAND, SAND_VS } from './shaders'
import { Builder } from './shapes'
import { rng } from './textures'

type P3 = number[]
const M = [0, 0, 0, 0], PAINT = [0, 0.55, 0, 0], STEEL = [0, 1, 0, 0], LEAF = [3, 0, 0, 0], MESH = [7, 1, 0, 0], rad = (a: number) => a * Math.PI / 180
const RED = [186, 48, 40], BLUE = [44, 92, 164], YELLOW = [226, 178, 44], GREEN = [44, 108, 88], WHITE = [224, 222, 210], RUST = [112, 66, 42], WOOD = [128, 82, 50], DARK = [92, 58, 38], GREY = [122, 124, 124]
const rand = rng(1999), any = (a: number, b: number) => a + (b - a) * rand()

/** A painted pipe; here and there the rust shows. */
function pipe(b: Builder, p: P3, q: P3, r: number, col: P3, chips = 1) {
  b.tube(p, q, r, r, col, PAINT, 8); const l = Math.hypot(...p.map((v, k) => q[k] - v)), at = (t: number) => p.map((v, k) => v + (q[k] - v) * t)
  for (let k = 0; k < chips; k++) { const t = any(0.04, 0.9), w = any(0.02, 0.06) / l, worn = col.map((c, i) => c * 0.5 + RUST[i] * 0.5), s = at(t), e = at(Math.min(1, t + w)), o = [any(-1, 1), any(-1, 1), any(-1, 1)].map(v => v * r * 0.22); b.tube(s.map((v, i) => v + o[i]), e.map((v, i) => v + o[i] * 0.4), r * 0.97, r * 0.9, worn, M, 7, false) }
}
/** Pipe bent through several points. */
function bent(b: Builder, p: P3[], r: number, col: P3, chips = 0) { for (let k = 1; k < p.length; k++) { pipe(b, p[k - 1], p[k], r, col, chips); if (k < p.length - 1) b.ball(p[k], [r, r, r], col, PAINT, 8) } }
/** A board from p to q, `w` wide and `t` thick. `w` lies level. */
function board(b: Builder, p: P3, q: P3, w: number, t: number, col: P3, info = M) {
  const d = p.map((v, k) => q[k] - v), l = Math.hypot(d[0], d[1]) || 1, s = [-d[1] / l * w / 2, d[0] / l * w / 2, 0], n = Math.hypot(...d), up = [-d[0] * d[2] / l / n * t, -d[1] * d[2] / l / n * t, l / n * t]
  const c = (e: P3, k: number, z: number) => e.map((v, i) => v + s[i] * k + up[i] * z), f = (a: P3[]) => b.quad(a, col, info)
  f([c(p, 1, 1), c(p, -1, 1), c(q, -1, 1), c(q, 1, 1)]); f([c(p, -1, 0), c(p, 1, 0), c(q, 1, 0), c(q, -1, 0)]); f([c(p, -1, 1), c(p, -1, 0), c(q, -1, 0), c(q, -1, 1)]); f([c(p, 1, 0), c(p, 1, 1), c(q, 1, 1), c(q, 1, 0)]); f([c(p, 1, 0), c(p, -1, 0), c(p, -1, 1), c(p, 1, 1)]); f([c(q, -1, 0), c(q, 1, 0), c(q, 1, 1), c(q, -1, 1)])
}

/** Bar along x. */
function frame(paint: P3, snapped?: number) {
  const b = new Builder(); pipe(b, [-2.35, 0, BAR], [2.35, 0, BAR], 0.038, paint, 5)
  for (const e of [-1, 1]) { for (const f of [-1, 1]) pipe(b, [e * 2.42, f * 0.72, -0.15], [e * 2.3, 0, BAR + 0.02], 0.034, paint, 3); pipe(b, [e * 2.37, -0.42, 0.92], [e * 2.37, 0.42, 0.92], 0.024, paint, 1) }
  for (const o of SEATS) for (const s of [-1, 1]) b.box([o + s * 0.22, 0, BAR - 0.045], [0.014, 0.03, 0.03], GREY, STEEL)
  if (snapped !== undefined) { const x = SEATS[snapped]; chain(b, [x - 0.22, 0, BAR - 0.05], [x - 0.2, 0.02, 0.62]); board(b, [x - 0.2, 0.02, 0.62], [x - 0.13, 0.05, 0.13], 0.2, 0.03, YELLOW); chain(b, [x + 0.22, 0, BAR - 0.05], [x + 0.22, 0, 1.72]); chain(b, [x - 0.13, 0.05, 0.14], [x + 0.1, 0.22, 0.01]) }
  return b
}
function chain(b: Builder, p: P3, q: P3) { const l = Math.hypot(...p.map((v, k) => q[k] - v)), n = Math.max(1, Math.round(l / 0.09)), at = (t: number) => p.map((v, k) => v + (q[k] - v) * t); for (let k = 0; k < n; k++) b.tube(at(k / n), at((k + 0.82) / n), k % 2 ? 0.011 : 0.007, k % 2 ? 0.011 : 0.007, GREY, STEEL, 5, false) }
/** Hangs from the origin. */
function seat() { const b = new Builder(); for (const s of [-1, 1]) { chain(b, [s * 0.22, 0, 0], [s * 0.22, 0, -CHAIN + 0.02]); b.box([s * 0.22, 0, -CHAIN], [0.014, 0.09, 0.022], GREY, STEEL) } return b.box([0, 0, -CHAIN], [0.26, 0.1, 0.017], YELLOW, M).box([0.02, 0, -CHAIN + 0.018], [0.15, 0.07, 0.002], WOOD, M) }

/** Slides down towards +x; the steps are at the origin. */
function slide() {
  const b = new Builder(), w = 0.24, path: P3[] = [[0.05, 0, 1.55], [0.45, 0, 1.5], [2.45, 0, 0.42], [2.8, 0, 0.31], [3.2, 0, 0.29]]
  for (let k = 1; k < path.length; k++) { board(b, path[k - 1], path[k], w * 2, 0.012, [150, 150, 150], STEEL); for (const s of [-1, 1]) { const o = (p: P3) => [p[0], s * w, p[2] + 0.1]; pipe(b, o(path[k - 1]), o(path[k]), 0.022, YELLOW, 1); b.quad([path[k - 1], path[k], o(path[k]), o(path[k - 1])].map((p, i) => i < 2 ? [p[0], s * w, p[2]] : p), RUST, M) } }
  for (const s of [-1, 1]) {
    bent(b, [[-0.62, s * w, -0.1], [0, s * w, 1.52], [0.02, s * w, 2.02], [0.22, s * w, 2.12], [0.42, s * w, 2.0], [0.5, s * w, 1.58]], 0.02, YELLOW, 1); pipe(b, [0.45, s * w, 1.48], [0.6, s * 0.34, -0.1], 0.022, YELLOW, 2); pipe(b, [2.75, s * w, 0.3], [2.75, s * w, -0.1], 0.02, YELLOW, 1)
  }
  for (let k = 0; k < 6; k++) { const z = 0.22 + k * 0.25, x = -0.5 + z / 1.62 * 0.62 - 0.03; b.box([x, 0, z], [0.04, w, 0.012], k === 2 ? RUST : YELLOW, PAINT) }
  return b
}

/** The climbing rocket that every estate had. */
function rocket() {
  const b = new Builder(), shape: [number, number][] = [[0, 0.92], [0.7, 0.8], [1.5, 0.84], [2.3, 0.74], [3, 0.5], [3.5, 0.26]], N = 8, r = (z: number) => { for (let k = 1; k < shape.length; k++) if (z <= shape[k][0]) { const [a, p] = shape[k - 1], [c, q] = shape[k]; return p + (q - p) * (z - a) / (c - a) } return 0.26 }
  for (let k = 0; k < N; k++) { const a = k / N * 6.28318 + 0.2, on = (z: number) => [Math.cos(a) * r(z), Math.sin(a) * r(z), z]; bent(b, [[Math.cos(a) * 0.92, Math.sin(a) * 0.92, -0.1], ...shape.map(([z]) => on(z))], 0.02, k % 2 ? BLUE : RED, 1) }
  for (const z of [0.45, 0.9, 1.35, 1.8, 2.25, 2.7, 3.1, 3.5]) for (let k = 0; k < N; k++) { if (z === 0.45 && k < 2) continue; const p = (j: number) => { const a = j / N * 6.28318 + 0.2; return [Math.cos(a) * r(z), Math.sin(a) * r(z), z] }; b.tube(p(k), p(k + 1), 0.016, 0.016, z > 2.9 ? RED : YELLOW, PAINT, 6, false) }
  b.tube([0, 0, 3.5], [0, 0, 4.15], 0.27, 0.05, RED, PAINT, 14).tube([0, 0, 4.15], [0, 0, 4.5], 0.014, 0.01, GREY, STEEL, 6); pipe(b, [0, 0, -0.1], [0, 0, 3.5], 0.028, GREY, 4)
  for (let k = 0; k < 4; k++) { const a = k * 1.5708 + 0.2, u = Math.cos(a), v = Math.sin(a), p = (d: number, z: number) => [u * d, v * d, z]; b.quad([p(0.9, 0.02), p(1.28, 0.02), p(1.2, 0.5), p(0.82, 1.05)], RED, PAINT) }
  return b
}

/** Turns round the origin. */
function carousel() {
  const b = new Builder().tube([0, 0, 0.2], [0, 0, 0.26], RIM - 0.05, RIM - 0.05, [104, 92, 78], M, 28).tube([0, 0, 0.17], [0, 0, 0.275], RIM, RIM, BLUE, PAINT, 28, false), n = 6
  for (let k = 0; k < n; k++) { const a = k / n * 6.28318, p = (d: number, z: number, t = a) => [Math.cos(t) * d, Math.sin(t) * d, z]; bent(b, [p(1.04, 0.24), p(1.04, 0.86), p(0.96, 0.94), p(0.14, 0.94)], 0.019, k % 2 ? YELLOW : RED, 1); const q = a + Math.PI / n; b.quad([p(0.2, 0.267, q - 0.2), p(1.02, 0.267, q - 0.42), p(1.02, 0.267, q + 0.42), p(0.2, 0.267, q + 0.2)], k % 2 ? RED : YELLOW, PAINT) }
  return b.tube([0, 0, 0], [0, 0, 1.02], 0.06, 0.06, GREY, STEEL, 10).tube([0, 0, 0.9], [0, 0, 0.98], 0.17, 0.17, BLUE, PAINT, 12)
}

function seesaw() {
  const b = new Builder(), t = 0.17, at = (x: number, z = 0, y = 0) => [x * Math.cos(t), y, 0.56 + x * Math.sin(t) + z]
  for (const s of [-1, 1]) { pipe(b, [-0.3, s * 0.2, -0.1], [0, s * 0.14, 0.56], 0.028, BLUE, 1); pipe(b, [0.3, s * 0.2, -0.1], [0, s * 0.14, 0.56], 0.028, BLUE, 1) } pipe(b, [0, -0.2, 0.55], [0, 0.2, 0.55], 0.03, BLUE, 0)
  board(b, at(-1.6), at(1.6), 0.2, 0.05, RED); for (const e of [-1, 1]) { board(b, at(e * 1.2, 0.05), at(e * 1.56, 0.05), 0.24, 0.02, YELLOW); bent(b, [at(e * 1.02, 0.04, -0.12), at(e * 1.0, 0.3, -0.12), at(e * 1.0, 0.3, 0.12), at(e * 1.02, 0.04, 0.12)], 0.013, YELLOW); tyre(b, e * 1.5, 0, 0, [40, 40, 42], 0.24) }
  return b
}
/** Half of it is in the ground. Stands across x. */
function tyre(b: Builder, x: number, y: number, a: number, col: P3, R = 0.29) { b.add(new THREE.TorusGeometry(R, 0.1, 8, 18, Math.PI).rotateX(Math.PI / 2).rotateZ(a).translate(x, y, -0.04), col, M) }

/** Where the rugs of the whole block are beaten. One has been forgotten. */
function rugFrame() {
  const b = new Builder(), c = [86, 104, 92]; for (const s of [-1, 1]) pipe(b, [s * 0.95, 0, -0.1], [s * 0.95, 0, 1.95], 0.034, c, 3); pipe(b, [-0.95, 0, 1.95], [0.95, 0, 1.95], 0.034, c, 2); pipe(b, [-0.95, 0, 1.15], [0.95, 0, 1.15], 0.03, c, 2)
  const base = [128, 34, 36], side = (x: number, s: number, z: number) => [x, s * (0.052 + 0.012 * Math.sin(x * 7 + z * 3)), z], top = 1.995, low = [0.72, 0.5]
  for (const [k, s] of [-1, 1].entries()) {
    const panel = (x0: number, x1: number, z0: number, z1: number, col: P3, out = 0) => { for (let i = 0; i < 6; i++) { const u = x0 + (x1 - x0) * i / 6, v = x0 + (x1 - x0) * (i + 1) / 6, o = (p: P3) => [p[0], p[1] + s * out, p[2]]; b.quad([o(side(u, s, z0)), o(side(v, s, z0)), o(side(v, s, z1)), o(side(u, s, z1))], col, M) } }, d = low[k]
    panel(-0.62, 0.42, d, top, base); for (const [x0, x1, z0, z1] of [[-0.58, 0.38, d + 0.05, d + 0.1], [-0.58, -0.54, d + 0.1, top], [0.34, 0.38, d + 0.1, top]]) panel(x0, x1, z0, z1, [206, 176, 112], 0.004)
    for (let j = 0; j < 4; j++) { const z = d + 0.3 + j * 0.3; if (z + 0.12 > top) break; b.quad([side(-0.28, s, z), side(-0.1, s, z - 0.11), side(0.08, s, z), side(-0.1, s, z + 0.11)].map(p => [p[0], p[1] + s * 0.016, p[2]]), [206, 176, 112], M).quad([side(-0.2, s, z), side(-0.1, s, z - 0.06), side(0, s, z), side(-0.1, s, z + 0.06)].map(p => [p[0], p[1] + s * 0.03, p[2]]), [34, 58, 84], M) }
    for (let i = 0; i < 26; i++) { const x = -0.61 + i * 0.041; b.box([x, side(x, s, d)[1], d - 0.03], [0.006, 0.003, 0.03], [216, 204, 172], M) }
  }
  return b.box([-0.1, 0, top], [0.52, 0.056, 0.008], base, M)
}

function sandpit(h: number) {
  const b = new Builder(); for (const s of [-1, 1]) { b.box([0, s * h, 0.06], [h + 0.06, 0.05, 0.11], s > 0 ? RED : BLUE, M).box([s * h, 0, 0.06], [0.05, h + 0.06, 0.11], s > 0 ? YELLOW : GREEN, M); for (const t of [-1, 1]) b.quad([[s * h, t * h, 0.19], [s * (h - 0.55), t * h, 0.19], [s * h, t * (h - 0.55), 0.19]], WOOD, M) }
  // a bucket, a spade, and three sand cakes
  b.tube([0.5, 0.35, 0.02], [0.5, 0.35, 0.2], 0.075, 0.105, [214, 52, 44], PAINT, 12, false).tube([0.5, 0.35, 0.03], [0.5, 0.35, 0.16], 0.07, 0.09, [176, 152, 112], M, 12); board(b, [0.05, 0.1, 0.035], [0.3, -0.05, 0.05], 0.035, 0.015, [46, 130, 196]); board(b, [0.3, -0.05, 0.04], [0.43, -0.13, 0.03], 0.1, 0.012, [46, 130, 196])
  for (const [x, y] of [[-0.3, 0.5], [-0.55, 0.35], [-0.2, 0.2]]) b.tube([x, y, 0], [x, y, 0.13], 0.1, 0.075, [186, 162, 120], M, 12); return b
}

/** Two towers with a rope bridge; from the first one two blue slides go down towards -x. Towers at 0 and `l` on the x axis. */
function castle(l: number) {
  const b = new Builder(), H = 1.2, R = 0.6, slideBlue = [34, 74, 178], rope = [176, 152, 110]
  for (const [k, x] of [0, l].entries()) {
    for (const u of [-1, 1]) for (const v of [-1, 1]) b.box([x + u * R, v * R, 1.15], [0.055, 0.055, 1.3], WOOD, M)
    for (let j = 0; j < 6; j++) b.box([x, -0.5 + j * 0.2, H], [R + 0.05, 0.09, 0.022], j % 2 ? WOOD : DARK, M)
    const z = 2.42, top = 3.02; for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { const a = j / 4, e = (j + 1.12) / 4, p = (t: number, u: number) => [x + u * 0.85, s * (0.86 - 0.86 * t), z - 0.12 + (top - z + 0.12) * t + 0.012 * (3 - j)]; b.quad([p(a, -1), p(a, 1), p(e, 1), p(e, -1)], j % 2 ? [150, 140, 118] : [136, 126, 104], M) }
    for (const u of [-1, 1]) b.quad([[x + u * 0.62, -0.62, z], [x + u * 0.62, 0.62, z], [x + u * 0.62, 0, top - 0.06]], DARK, M)
    for (const v of [-1, 1]) for (const h of [0.35, 0.75]) b.box([x, v * R, H + h], [R, 0.025, 0.045], WOOD, M)
    if (k) for (const h of [0.35, 0.75]) b.box([x + R, 0, H + h], [0.025, R, 0.045], WOOD, M); else for (let j = 0; j < 5; j++) pipe(b, [-0.2, -R - 0.42 + j * 0.085, 0.2 + j * 0.24], [0.25, -R - 0.42 + j * 0.085, 0.2 + j * 0.24], 0.018, WOOD, 0)
    if (k) b.box([x, -R - 0.03, 0.62], [0.5, 0.02, 0.5], slideBlue, PAINT)
  }
  for (const u of [-0.24, 0.29]) board(b, [u, -R - 0.5, 0], [u, -R - 0.02, H + 0.1], 0.05, 0.05, DARK)
  const a = R + 0.08, w = l - 2 * a, sag = (t: number) => H - 0.2 * Math.sin(t * Math.PI), N = 11
  for (let k = 0; k < N; k++) { const t = (k + 0.5) / N; b.box([a + w * t, 0, sag(t)], [w / N * 0.42, 0.42, 0.02], k % 3 ? WOOD : DARK, M) }
  for (const s of [-1, 1]) for (let k = 0; k < N; k++) { const p = (j: number, up: number) => [a + w * j / N, s * 0.46, sag(j / N) + up]; b.tube(p(k, 0.72), p(k + 1, 0.72), 0.016, 0.016, rope, M, 6, false).tube(p(k, 0), p(k + 1, 0.72), 0.009, 0.009, rope, M, 5, false).tube(p(k, 0.72), p(k + 1, 0), 0.009, 0.009, rope, M, 5, false) }
  for (const s of [-1, 1]) {
    const y = s * 0.29, p: P3[] = [[-R, y, H + 0.03], [-0.95, y, H - 0.02], [-1.6, y, 0.86], [-2.3, y, 0.46], [-2.8, y, 0.26], [-3.25, y, 0.23]]
    for (let k = 1; k < p.length; k++) { board(b, p[k - 1], p[k], 0.42, 0.03, slideBlue, STEEL); for (const e of [-1, 1]) b.quad([p[k - 1], p[k], [p[k][0], 0, p[k][2] + 0.15], [p[k - 1][0], 0, p[k - 1][2] + 0.15]].map(q => [q[0], y + e * 0.22, q[2]]), slideBlue, PAINT) }
    pipe(b, [-2.75, y, 0.25], [-2.75, y, -0.1], 0.03, GREY, 0)
  }
  return b
}

/** Chalk on the asphalt: one, two, one, two, one and heaven. */
function hopscotch(b: Builder, put: (x: number, y: number) => P3) {
  const c = [232, 230, 222], S = 0.42, line = (x0: number, y0: number, x1: number, y1: number) => { const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * 0.022, ny = (x1 - x0) / l * 0.022; b.quad([put(x0 - nx, y0 - ny), put(x1 - nx, y1 - ny), put(x1 + nx, y1 + ny), put(x0 + nx, y0 + ny)], c, M) }
  const box = (x: number, y: number) => { line(x, y, x + S, y + any(-0.02, 0.02)); line(x + S, y, x + S, y + S); line(x + S, y + S, x, y + S); line(x, y + S, x, y) }
  for (const [k, two] of [0, 0, 1, 0, 1, 0].entries()) { if (two) { box(k * S, 0); box(k * S, -S) } else box(k * S, -S / 2) }
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k / 10 * Math.PI, e = a + Math.PI / 10; line(6 * S + Math.cos(a) * 0.5, Math.sin(a) * 0.5, 6 * S + Math.cos(e) * 0.5, Math.sin(e) * 0.5) }
}

/** Standing bottle, origin on the ground. */
function bottle(kind: Empty['kind']) {
  const G = [2, 0, 0, 0], c = kind === 'green' ? [46, 92, 48] : [176, 190, 176], b = new Builder().tube([0, 0, 0], [0, 0, 0.185], 0.036, 0.036, c, G, 10).tube([0, 0, 0.185], [0, 0, 0.235], 0.036, 0.015, c, G, 10, false).tube([0, 0, 0.235], [0, 0, 0.3], 0.015, 0.016, c, G, 8)
  return (kind === 'soda' ? b.tube([0, 0, 0.002], [0, 0, 0.014], 0.0365, 0.0365, [232, 118, 26], G, 10).tube([0, 0, 0.05], [0, 0, 0.14], 0.0375, 0.0375, [240, 232, 206], M, 10, false) : b.tube([0, 0, 0.05], [0, 0, 0.14], 0.0375, 0.0375, [226, 216, 186], M, 10, false)).build()
}

export function playgroundModel(p: Playground, world: World, mat: THREE.Material, depth: THREE.Material, shared: Uniforms) {
  const group = new THREE.Group(), shadow = new THREE.Group(), q = p.plan, all = new Builder(), net = new Builder(), chalk = new Builder()
  /** Puts a thing from its own coordinates into the world, on the ground. */
  const put = (b: Builder, x: number, y: number, a: number, z = world.ground(x, y)) => { const n = all.v.length, c = Math.cos(a), s = Math.sin(a); for (const v of b.v) all.v.push([x + v[0] * c - v[1] * s, y + v[0] * s + v[1] * c, z + v[2], v[3] * c - v[4] * s, v[3] * s + v[4] * c, ...v.slice(5)]); for (const i of b.i) all.i.push(i + n) }
  for (const s of q.swings) put(frame(s.paint === 'red' ? RED : BLUE, s.snapped), s.x, s.y, rad(s.a))
  for (const s of q.slides) put(slide(), s.x, s.y, rad(s.a))
  put(rocket(), q.rocket.x, q.rocket.y, 0); put(seesaw(), q.seesaw.x, q.seesaw.y, rad(q.seesaw.a)); put(rugFrame(), q.rug.x, q.rug.y, rad(q.rug.a)); put(sandpit(q.sandpit.half), q.sandpit.x, q.sandpit.y, rad(q.sandpit.a))
  { const [x, y] = q.castle.from, dx = q.castle.to[0] - x, dy = q.castle.to[1] - y; put(castle(Math.hypot(dx, dy)), x, y, Math.atan2(dy, dx)) }
  { const { from: f, to: t, n } = q.tyres, a = Math.atan2(t[1] - f[1], t[0] - f[0]), cols = [WHITE, RED, YELLOW, BLUE, WHITE, GREEN]; for (let k = 0; k < n; k++) { const b = new Builder(), u = k / (n - 1); tyre(b, 0, 0, Math.PI / 2 + any(-0.12, 0.12), cols[k % 6]); put(b, f[0] + (t[0] - f[0]) * u, f[1] + (t[1] - f[1]) * u, a) } }

  // green fence of welded mesh
  const posts = new Builder()
  for (const f of q.fence) {
    let last: P3 | null = null
    along(f, 2.4, (x, y) => {
      const z = world.ground(x, y); pipe(posts, [x, y, z - 0.1], [x, y, z + 1.14], 0.028, GREEN, 1)
      if (last) { const [u, v, w] = last, l = Math.hypot(x - u, y - v); for (const h of [0.1, 1.06]) pipe(posts, [u, v, w + h], [x, y, z + h], 0.016, GREEN, 1); net.quad([[u, v, w + 0.1], [x, y, z + 0.1], [x, y, z + 1.06], [u, v, w + 1.06]], GREEN, MESH, [[0, 0], [l, 0], [l, 0.96], [0, 0.96]]) }
      last = [x, y, z]
    })
  }
  put(posts, 0, 0, 0, 0)
  { const b = new Builder(); for (const [x, c] of [[0, 0], [0.62, 1], [1.24, 2]]) for (let k = 0; k < 6; k++) b.tube([x, 0, 0.08 + k * 0.17], [x, 0, 0.25 + k * 0.17], 0.02, 0.02, (k + c) % 2 ? YELLOW : [40, 40, 42], PAINT, 8, false); for (const z of [0.12, 0.6, 1.06]) pipe(b, [0, 0, z], [1.24, 0, z], 0.016, YELLOW, 1); put(b, q.gate.x, q.gate.y, rad(q.gate.a)) }

  // bushes in front of the block
  { const r = rng(5), spots: [number, number][] = []; let len = 0; for (let k = 1; k < q.shrubs.p.length; k++) len += Math.hypot(q.shrubs.p[k][0] - q.shrubs.p[k - 1][0], q.shrubs.p[k][1] - q.shrubs.p[k - 1][1]); along(q.shrubs.p, len / q.shrubs.n, (x, y) => spots.push([x + (r() - 0.5) * 1.1, y + (r() - 0.5) * 1.5]))
    for (const [x, y] of spots) { const b = new Builder(), h = 0.5 + 0.75 * r(), w = h * (0.75 + 0.3 * r()), k = r(), col = k < 0.55 ? [84, 106, 56] : k < 0.75 ? [122, 130, 66] : k < 0.88 ? [84, 50, 50] : [118, 142, 92]; for (let i = 0; i < 9; i++) { const t = i * 2.4 + r(), o = i ? w * any(0.35, 0.62) : 0; b.ball([Math.cos(t) * o, Math.sin(t) * o, h * (i ? 0.3 + 0.45 * r() : 0.46)], [w * any(0.36, 0.52), w * any(0.36, 0.52), h * any(0.3, 0.44)], col.map(c => c * any(0.82, 1.05)), LEAF, 9) }
      if (k >= 0.88) for (let i = 0; i < 9; i++) { const t = i * 2.4, e = 0.35 + 0.5 * r(); b.ball([Math.cos(t) * w * e, Math.sin(t) * w * e, h * 1.02], [0.09, 0.09, 0.07], [232, 230, 206], M, 6) } put(b, x, y, 0) } }
  hopscotch(chalk, (x, y) => { const a = rad(q.hopscotch.a), u = q.hopscotch.x + x * Math.cos(a) - y * Math.sin(a), v = q.hopscotch.y + x * Math.sin(a) + y * Math.cos(a); return [u, v, world.floor(u, v) + 0.02] })

  const still = all.build(); group.add(new THREE.Mesh(still, mat), new THREE.Mesh(net.build(), mat), new THREE.Mesh(chalk.build(), mat)); shadow.add(new THREE.Mesh(still, depth))
  const pair = (g: THREE.BufferGeometry) => { const m = [new THREE.Mesh(g, mat), new THREE.Mesh(g, depth)]; group.add(m[0]); shadow.add(m[1]); return m }
  const board0 = seat().build(), seats = p.seats.map(s => { const m = pair(board0); for (const k of m) { k.position.set(s.x, s.y, s.z + BAR - 0.05); k.rotation.order = 'ZXY' } return m })
  const wheel = pair(carousel().build()); for (const m of wheel) m.position.set(q.carousel.x, q.carousel.y, world.ground(q.carousel.x, q.carousel.y))
  const glass = { soda: bottle('soda'), green: bottle('green') }, empties = p.empties.map(e => { const m = pair(glass[e.kind]); for (const k of m) { k.rotation.order = 'ZXY'; k.rotation.set(e.lying ? -Math.PI / 2 : 0, 0, e.turn); k.position.set(e.x, e.y, e.z + (e.lying ? 0.037 : 0)) } return m })

  // sand: rings and ribbons that fade out at the edge
  const at: number[] = [], far: number[] = [], idx: number[] = [], point = (x: number, y: number, f: number) => { at.push(x, y, world.ground(x, y) + 0.016); far.push(f) }
  for (const [x, y, a, b, t] of q.sand) { const n0 = far.length, N = 28, W = 7, c = Math.cos(rad(t)), s = Math.sin(rad(t)); for (let i = 0; i <= W; i++) for (let k = 0; k <= N; k++) { const u = Math.cos(k / N * 6.28318) * a * 1.15 * i / W, v = Math.sin(k / N * 6.28318) * b * 1.15 * i / W; point(x + u * c - v * s, y + u * s + v * c, i / W); if (i < W && k < N) { const n = n0 + i * (N + 1) + k; idx.push(n, n + N + 1, n + N + 2, n, n + N + 2, n + 1) } } }
  for (const r of q.paths) { const row: [number, number, number][] = []; along(r.p, 0.7, (x, y, a) => row.push([x, y, a])); const n0 = far.length, E = [-1, -0.5, 0, 0.5, 1]; row.forEach(([x, y, a], i) => { const w = r.w * (0.75 + 0.14 * Math.sin(i * 1.3) + 0.1 * Math.sin(i * 0.47)); for (const e of E) point(x - Math.sin(a) * e * w, y + Math.cos(a) * e * w, Math.max(Math.abs(e), i === 0 || i === row.length - 1 ? 0.8 : 0)); if (i) for (let k = 0; k < 4; k++) { const n = n0 + (i - 1) * 5 + k; idx.push(n, n + 5, n + 6, n, n + 6, n + 1) } }) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('far', new THREE.Float32BufferAttribute(far, 1)); g.setIndex(idx)
  const sand = new THREE.Mesh(g, material(shared, SAND_VS, SAND, {}, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 })); sand.renderOrder = 1; group.add(sand)

  return {
    group, shadow,
    draw(view: { x: number; y: number }) {
      const d = Math.hypot(view.x + 14, view.y - 44); group.visible = d < 420; shadow.visible = d < 110; if (d > 160) return
      p.seats.forEach((s, k) => { for (const m of seats[k]) m.rotation.set(s.angle, 0, s.a) }); for (const m of wheel) m.rotation.z = p.turn
      p.empties.forEach((e, k) => { for (const m of empties[k]) m.visible = !e.broken && d < 90 })
    },
  }
}
