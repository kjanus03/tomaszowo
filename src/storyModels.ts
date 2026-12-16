/** What the story leaves in the village: names sprayed on walls, a jacket on the road, a number on a garage. */
import * as THREE from 'three'
import type { Tag } from './frame'
import { material, type Uniforms } from './scene'
import { PROPS, VS } from './shaders'
import { Builder } from './shapes'
import { rng } from './textures'
import type { World } from './world'

const W = 512, H = 256, SPRAY = ['#17171c', '#b3261c', '#1b3f8f'], OVER = ['#b3261c', '#17171c', '#17171c']
/** strokes of the letters in a unit box, y down */
const LETTERS = [
  [[[0.1, 0], [0.06, 1]], [[0.88, 0.04], [0.14, 0.55], [0.95, 1.02]]],
  [[[0, 1.02], [0.46, -0.04], [0.98, 1]], [[0.18, 0.68], [0.84, 0.6]]],
  [[[0, 1], [0.1, 0], [0.5, 0.62], [0.9, -0.02], [1, 1.04]]],
  [[[0.5, 0.02], [0.46, 1]]],
  [[[0.12, -0.02], [0.08, 0.96], [0.95, 0.9]]],
]

/** Rows 0 to 2: one name each, plain on the left, crossed out on the right. Row 3: the number on the garage. */
function sheet() {
  const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 4; const g = c.getContext('2d')!; g.lineCap = g.lineJoin = 'round'
  for (let k = 0; k < 3; k++) for (let crossed = 0; crossed < 2; crossed++) {
    const r = rng(k * 5 + 2), j = (n: number) => (r() - 0.5) * n; g.save(); g.translate(crossed * W, k * H); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.strokeStyle = SPRAY[k]; g.lineWidth = 21
    LETTERS.forEach((strokes, n) => {
      const x = 34 + n * 92 - (n === 4 ? 26 : 0), w = n === 3 ? 34 : n === 2 ? 84 : 66, y = 52 + j(22), h = 128 + j(18)
      for (const s of strokes) {
        g.beginPath(); for (const [u, v] of s) g.lineTo(x + u * w + j(9), y + v * h + j(9)); g.stroke()
        if (r() < 0.6) { const [u, v] = s[s.length - 1]; g.save(); g.lineWidth = 5; g.beginPath(); g.moveTo(x + u * w, y + v * h); g.lineTo(x + u * w + 1, Math.min(H - 6, y + v * h + 18 + 44 * r())); g.stroke(); g.restore() }   // paint runs down
      }
    })
    if (crossed) { g.strokeStyle = OVER[k]; g.lineWidth = 17; g.beginPath(); for (const [x, y] of [[14, 168], [480, 66], [40, 108], [496, 150], [22, 214]]) g.lineTo(x + j(14), y + j(14)); g.stroke() }
    g.restore()
  }
  g.strokeStyle = '#1c2f63'; g.lineWidth = 26; g.translate(0, 3 * H); for (const s of [[[120, 70], [176, 34], [172, 222]], [[352, 224], [356, 34], [248, 164], [412, 160]]]) { g.beginPath(); for (const [x, y] of s) g.lineTo(x, y); g.stroke() }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}

/** A flat picture just off the wall. */
function onWall(t: Tag, w: World, [cx, cy]: [number, number]) {
  const s = Math.sin(t.heading), c = Math.cos(t.heading), n = [-s, c], right = [-c, -s], up = w.ground(t.x + n[0] * 2, t.y + n[1] * 2) + t.up, h = t.w / 4, at = [[0, 0], [1, 0], [1, 1], [0, 1]]
  return new Builder().quad(at.map(([u, v]) => [t.x + right[0] * (u - 0.5) * t.w + n[0] * 0.04, t.y + right[1] * (u - 0.5) * t.w + n[1] * 0.04, up + (v * 2 - 1) * h]), [255, 255, 255], [4, 0, 0, 0], at.map(([u, v]) => [(cx + u) / 2, 1 - (cy + 1 - v) / 4])).build()
}

export function wallModels(tags: Tag[], door: Tag, w: World, shared: Uniforms) {
  const mat = material(shared, VS, PROPS, { signs: { value: sheet() } }, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), group = new THREE.Group()
  const names = tags.map((t, k) => [0, 1].map(x => { const m = new THREE.Mesh(onWall(t, w, [x, k]), mat); group.add(m); return m })); group.add(new THREE.Mesh(onWall(door, w, [0, 3]), mat))
  return { group, cross(list: number[]) { names.forEach(([a, b], k) => { b.visible = list.includes(k); a.visible = !b.visible }) } }
}

const DENIM = [70, 96, 142], SEAM = [196, 150, 84], WOOL = [232, 222, 198], CLOTH = [0, 0, -1, 0]
const pad = (b: Builder, at: number[], size: number[], turn: number, c: number[]) => b.add(new THREE.SphereGeometry(1, 14, 8).scale(size[0], size[1], size[2]).rotateZ(turn).translate(at[0], at[1], at[2]), c, CLOTH)
/** Denim jacket with a woolly collar, dropped on its front. */
export function jacketGeometry() {
  const b = new Builder()
  pad(b, [0, 0, 0.05], [0.3, 0.36, 0.085], 0, DENIM); pad(b, [0, 0.2, 0.06], [0.33, 0.18, 0.08], 0, DENIM.map(v => v * 1.08)); pad(b, [0.02, -0.3, 0.05], [0.27, 0.09, 0.06], 0.08, DENIM.map(v => v * 0.8))
  for (const [x, y, a, l] of [[-0.42, 0.06, -0.75, 0.3], [0.44, 0.2, 1.25, 0.3]]) pad(b, [x, y, 0.045], [0.085, l, 0.065], a, DENIM.map(v => v * 0.92))
  pad(b, [-0.64, -0.16, 0.04], [0.08, 0.05, 0.05], -0.75, DENIM.map(v => v * 0.75)); pad(b, [0.73, 0.28, 0.04], [0.05, 0.085, 0.05], 0.1, DENIM.map(v => v * 0.75))
  for (let k = 0; k < 9; k++) { const a = -0.25 + k / 8 * 3.64; b.ball([Math.cos(a) * 0.15, 0.35 + Math.sin(a) * 0.07, 0.09], [0.05, 0.045, 0.045], WOOL, CLOTH, 8) }
  for (const s of [-1, 1]) b.tube([s * 0.13, 0.22, 0.137], [s * 0.1, -0.22, 0.118], 0.004, 0.004, SEAM, CLOTH, 4)
  return b.tube([-0.24, 0.17, 0.118], [0.24, 0.17, 0.118], 0.004, 0.004, SEAM, CLOTH, 4).build()
}
/** The same jacket rolled up behind the rider. Origin on the seat. */
export function rollGeometry() {
  const b = new Builder().add(new THREE.CapsuleGeometry(0.075, 0.2, 4, 12).rotateZ(Math.PI / 2), DENIM, CLOTH)
  for (const x of [-0.085, 0.07]) b.add(new THREE.TorusGeometry(0.077, 0.006, 6, 16).rotateY(Math.PI / 2).translate(x, 0, 0), [40, 34, 30], CLOTH)
  for (let k = 0; k < 6; k++) b.ball([0.12 + 0.012 * Math.sin(k), 0.05 * Math.cos(k), 0.05 * Math.sin(k)], [0.035, 0.035, 0.035], WOOL, CLOTH, 7)
  return b.build()
}
