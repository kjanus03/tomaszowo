/** What dogs and hens are made of. No drawing here: a worker melts them while the game goes on. They face +y, feet at 0. */
import { type Limb, sculpt } from './sculpt'

type RGB = number[]
/** `size`: 1 is a dog of 45 cm at the shoulder; `legs`: how long they are; `ears`: hanging or standing */
export interface Breed { size: number; legs: number; ears: 'down' | 'up'; back: RGB; belly: RGB; paws: RGB; snout: RGB; ear: RGB; curl: number; fat: number }
/** Rockyta's three: a black and tan one, a long low brown one, a small white one with spots that pretends not to know German. */
export const DOGS: Breed[] = [
  { size: 1.0, legs: 1, ears: 'down', back: [38, 32, 30], belly: [70, 54, 42], paws: [164, 104, 56], snout: [172, 112, 62], ear: [30, 26, 25], curl: 0.5, fat: 1 },
  { size: 0.86, legs: 0.62, ears: 'down', back: [142, 82, 42], belly: [186, 128, 78], paws: [204, 158, 108], snout: [120, 70, 38], ear: [104, 58, 30], curl: 0.1, fat: 1.12 },
  { size: 0.66, legs: 0.85, ears: 'up', back: [232, 224, 210], belly: [244, 240, 230], paws: [240, 234, 222], snout: [236, 226, 210], ear: [92, 62, 42], curl: 1, fat: 1.05 },
]
const mirror = (l: Limb[]): Limb[] => l.flatMap(q => [q, { ...q, a: [-q.a[0], q.a[1], q.a[2]], b: [-q.b[0], q.b[1], q.b[2]] }])
/** bones: 0 body, 1 head, 2 tail, 3 4 front legs, 5 6 hind legs, left first */
export function dogParts(d: Breed): Limb[] {
  const S = d.size, low = (1 - d.legs) * 0.24, up = (p: number[]) => [p[0] * S, p[1] * S, (p[2] - low) * S], leg = (p: number[]) => [p[0] * S, p[1] * S, p[2] * d.legs * S], F = d.fat
  const body = (a: number[], b: number[], ra: number, rb: number, col: RGB, bone = 0): Limb => ({ a: up(a), b: up(b), ra: ra * S, rb: rb * S, col, bone }), limb = (a: number[], b: number[], ra: number, rb: number, col: RGB, bone: number): Limb => ({ a: leg(a), b: leg(b), ra: ra * S, rb: rb * S, col, bone })
  const one = (x: number): Limb[] => { const k = x < 0 ? 0 : 1; return [
    limb([x * 0.068, 0.16, 0.33], [x * 0.066, 0.145, 0.17], 0.042, 0.024, d.back, 3 + k), limb([x * 0.066, 0.145, 0.17], [x * 0.066, 0.155, 0.035], 0.022, 0.020, d.paws, 3 + k), limb([x * 0.066, 0.158, 0.026], [x * 0.066, 0.19, 0.022], 0.026, 0.022, d.paws, 3 + k),
    limb([x * 0.066, -0.20, 0.33], [x * 0.078, -0.165, 0.20], 0.062, 0.034, d.back, 5 + k), limb([x * 0.078, -0.165, 0.20], [x * 0.076, -0.245, 0.115], 0.030, 0.020, d.paws, 5 + k), limb([x * 0.076, -0.245, 0.115], [x * 0.076, -0.225, 0.035], 0.019, 0.019, d.paws, 5 + k), limb([x * 0.076, -0.222, 0.026], [x * 0.076, -0.19, 0.022], 0.026, 0.022, d.paws, 5 + k),
  ] }
  return [
    body([0, 0.15, 0.39], [0, -0.02, 0.385], 0.108 * F, 0.098 * F, d.back), body([0, 0.0, 0.385], [0, -0.21, 0.40], 0.094 * F, 0.088 * F, d.back), body([0, 0.17, 0.34], [0, -0.05, 0.335], 0.080 * F, 0.070 * F, d.belly),
    body([0, 0.19, 0.44], [0, 0.275, 0.555], 0.070, 0.056, d.back, 1), body([0, 0.30, 0.585], [0, 0.325, 0.575], 0.070, 0.060, d.back, 1), body([0, 0.35, 0.558], [0, 0.445, 0.540], 0.042, 0.027, d.snout, 1), body([0, 0.34, 0.535], [0, 0.42, 0.520], 0.030, 0.019, d.belly, 1),
    ...mirror(d.ears === 'down' ? [body([0.058, 0.285, 0.625], [0.088, 0.290, 0.525], 0.018, 0.026, d.ear, 1)] : [body([0.042, 0.280, 0.635], [0.056, 0.275, 0.725], 0.026, 0.009, d.ear, 1)]),
    body([0, -0.275, 0.43], [0, -0.40, 0.47 + 0.05 * d.curl], 0.028, 0.020, d.back, 2), body([0, -0.40, 0.47 + 0.05 * d.curl], [0, -0.44 + 0.14 * d.curl, 0.56 + 0.08 * d.curl], 0.020, 0.011, d.belly, 2), ...one(-1), ...one(1),
  ]
}
const RUST = [176, 92, 44], YOLK = [232, 164, 40], RED = [206, 30, 26]
/** bones: 0 body, 1 neck and head, 2 3 legs */
export const HEN: Limb[] = [
  { a: [0, 0.055, 0.20], b: [0, -0.055, 0.185], ra: 0.074, rb: 0.080, col: RUST, bone: 0 }, { a: [0, -0.09, 0.215], b: [0, -0.175, 0.315], ra: 0.050, rb: 0.016, col: [120, 58, 30], bone: 0 }, { a: [0.024, -0.09, 0.215], b: [0.030, -0.185, 0.285], ra: 0.036, rb: 0.012, col: [96, 46, 26], bone: 0 }, { a: [-0.024, -0.09, 0.215], b: [-0.030, -0.185, 0.285], ra: 0.036, rb: 0.012, col: [96, 46, 26], bone: 0 },
  ...mirror([{ a: [0.066, 0.035, 0.205], b: [0.070, -0.085, 0.190], ra: 0.034, rb: 0.018, col: [150, 74, 36], bone: 0 }]),
  { a: [0, 0.095, 0.245], b: [0, 0.128, 0.335], ra: 0.046, rb: 0.026, col: [206, 120, 56], bone: 1 }, { a: [0, 0.135, 0.352], b: [0, 0.140, 0.350], ra: 0.029, rb: 0.027, col: [206, 120, 56], bone: 1 }, { a: [0, 0.165, 0.348], b: [0, 0.198, 0.340], ra: 0.011, rb: 0.004, col: YOLK, bone: 1 },
  { a: [0, 0.110, 0.388], b: [0, 0.155, 0.386], ra: 0.011, rb: 0.009, col: RED, bone: 1 }, { a: [0, 0.166, 0.322], b: [0, 0.164, 0.306], ra: 0.010, rb: 0.009, col: RED, bone: 1 },
  ...[-1, 1].flatMap(x => [{ a: [x * 0.034, 0, 0.13], b: [x * 0.034, 0.006, 0.016], ra: 0.013, rb: 0.0085, col: YOLK, bone: x < 0 ? 2 : 3 }, { a: [x * 0.034, 0.006, 0.010], b: [x * 0.030, 0.052, 0.008], ra: 0.0085, rb: 0.007, col: YOLK, bone: x < 0 ? 2 : 3 }, { a: [x * 0.034, 0.006, 0.010], b: [x * 0.056, 0.038, 0.008], ra: 0.0085, rb: 0.007, col: YOLK, bone: x < 0 ? 2 : 3 }]),
]

export interface Hide { position: Float32Array; normal: Float32Array; color: Float32Array; held: Float32Array; index: Uint16Array }
/** Skin and eyes of one animal; `held`: two bones and how much each of them holds. */
export function hide(kind: number | 'hen'): Hide {
  const d = kind === 'hen' ? null : DOGS[kind], S = d?.size ?? 1, low = d ? (1 - d.legs) * 0.24 : 0, s = d ? sculpt(dogParts(d), 0.0165 * S, 0.032 * S) : sculpt(HEN, 0.0105, 0.016)
  const eyes = d ? [...[-1, 1].map(x => ({ at: [x * 0.036 * S, 0.372 * S, (0.597 - low) * S], r: 0.011 * S, col: [20, 14, 12] })), { at: [0, 0.468 * S, (0.548 - low) * S], r: 0.017 * S, col: [18, 15, 16] }] : [-1, 1].map(x => ({ at: [x * 0.026, 0.150, 0.358], r: 0.005, col: [16, 12, 10] }))
  const P: number[] = [], N: number[] = [], C: number[] = [], H: number[] = [], I = s.i; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (const q of s.v) { const f = 0.86 + 0.28 * rnd(); P.push(...q.p); N.push(...q.n); C.push(...q.c.map(c => Math.min(1, c / 255 * f)), 1); H.push(...q.b, ...q.w) }
  for (const e of eyes) { const n = P.length / 3, A = 10, B = 7; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const u = i / A * 2 * Math.PI, v = j / B * Math.PI, m = [Math.sin(v) * Math.cos(u), Math.sin(v) * Math.sin(u), Math.cos(v)]; P.push(...m.map((q, k) => e.at[k] + q * e.r)); N.push(...m); C.push(...e.col.map(c => c / 255), 1); H.push(1, 1, 1, 0); if (i < A && j < B) { const k = n + j * (A + 1) + i; I.push(k, k + A + 1, k + 1, k + 1, k + A + 1, k + A + 2) } } }
  return { position: new Float32Array(P), normal: new Float32Array(N), color: new Float32Array(C), held: new Float32Array(H), index: new Uint16Array(I) }
}
