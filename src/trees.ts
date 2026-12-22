/** Trees as instances: full leaves near the camera, simpler ones further away, only those in view. */
import * as THREE from 'three'
import type { Tree } from './load'
import type { Uniforms } from './scene'
import { DEPTH_TREE_FS, TREE, TREE_VS } from './shaders'
import { CROWN, treeGeometry } from './shapes'
import { leafTexture, rng } from './textures'

const CARDS = [[30, 26, 46, 34], [9, 8, 13, 11], [5, 5, 6, 6]], WIDTH = [1.05, 0.95, 1.1, 1.15], MID = 280

class Batch {
  n = 0
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry>
  private ia: THREE.InstancedBufferAttribute; private ib: THREE.InstancedBufferAttribute
  constructor(g: THREE.BufferGeometry, size: number, mat: THREE.Material, into: THREE.Object3D) {
    const q = new THREE.InstancedBufferGeometry(); q.index = g.index; for (const k of Object.keys(g.attributes)) q.setAttribute(k, g.getAttribute(k))
    this.ia = new THREE.InstancedBufferAttribute(new Float32Array(size * 4), 4); this.ib = new THREE.InstancedBufferAttribute(new Float32Array(size * 4), 4)
    for (const [k, a] of [['ia', this.ia], ['ib', this.ib]] as const) { a.setUsage(THREE.DynamicDrawUsage); q.setAttribute(k, a) }
    this.mesh = new THREE.Mesh(q, mat); this.mesh.frustumCulled = false; into.add(this.mesh)
  }
  put(a: Float32Array, k: number) { const n = this.n++ * 4, p = this.ia.array, q = this.ib.array; for (let c = 0; c < 4; c++) { p[n + c] = a[k + c]; q[n + c] = a[k + 4 + c] } }
  done() { this.mesh.geometry.instanceCount = this.n; this.mesh.visible = this.n > 0; for (const a of [this.ia, this.ib]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true } }
}

/** room for a forest that is put up for a scene, per kind */
const EXTRA = 260
export function buildTrees(list: Tree[], shared: Uniforms, scene: THREE.Object3D, casters: THREE.Object3D) {
  const r = rng(2), data = [0, 1, 2, 3].map(s => { const l = list.filter(t => t.species === s), a = new Float32Array(l.length * 8); l.forEach((t, k) => a.set([t.x, t.y, t.z, t.h, t.r * WIDTH[s], 0, r(), Math.min(0.74, Math.max(s === 3 ? 0.02 : 0.12, t.base * 0.9))], k * 8)); return a })
  const batches = data.map((a, s) => {
    const own = { leaf: { value: leafTexture(s) }, crown0: { value: CROWN[s] } }, mat = (fs: string) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: TREE_VS, fragmentShader: fs, uniforms: { ...shared, ...own }, side: THREE.DoubleSide }), m = mat(TREE), n = a.length / 8 + (s === 1 || s === 3 ? EXTRA : 0), g = CARDS.map(c => treeGeometry(s, c[s]))
    return { lod: g.map(q => new Batch(q, n, m, scene)), shade: new Batch(g[2], n, mat(DEPTH_TREE_FS), casters) }
  })
  let was: number[] = [], extra: Float32Array[] = []
  const row = (l: Tree[], s: number, r: () => number) => { const a = new Float32Array(l.length * 8); l.forEach((t, k) => a.set([t.x, t.y, t.z, t.h, t.r * WIDTH[s], 0, r(), Math.min(0.74, Math.max(s === 3 ? 0.02 : 0.12, t.base * 0.9))], k * 8)); return a }
  return {
    /** More trees, for a while; an empty list takes them away. At most `EXTRA` pines and as many spruces. */
    plant(list: Tree[]) { const r = rng(9); extra = list.length ? [0, 1, 2, 3].map(s => row(list.filter(t => t.species === s).slice(0, s === 1 || s === 3 ? EXTRA : 0), s, r)) : []; was = [] },
    /** Trees close to the camera hide the rider, so anything within 1.5 m of it is skipped. */
    update(camera: THREE.PerspectiveCamera, near: number, sx: number, sy: number, span: number) {
      const e = camera.matrixWorld.elements, cx = e[12], cy = e[13], l = Math.hypot(e[8], e[9]), now = [cx, cy, e[8], e[9], near, camera.fov, sx, sy]
      if (was.length && Math.hypot(now[0] - was[0], now[1] - was[1]) < 3 && Math.hypot(now[2] - was[2], now[3] - was[3]) < 0.06 && near === was[4] && Math.abs(now[5] - was[5]) < 3 && Math.hypot(sx - was[6], sy - was[7]) < 4) return
      was = now; const all = l < 0.3 ? -2 : Math.cos(Math.min(3, Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect) + 0.16)), fx = -e[8] / (l || 1), fy = -e[9] / (l || 1)
      data.forEach((whole, s) => {
        const b = batches[s]; b.shade.n = 0; for (const q of b.lod) q.n = 0
        for (const a of extra.length ? [whole, extra[s]] : [whole]) for (let k = 0; k < a.length; k += 8) {
          const dx = a[k] - cx, dy = a[k + 1] - cy, d = Math.hypot(dx, dy)
          if (d > 1.5 && (d < 22 || (dx * fx + dy * fy) / d > all)) b.lod[d < near ? 0 : d < MID ? 1 : 2].put(a, k)
          if (Math.hypot(a[k] - sx, a[k + 1] - sy) < span) b.shade.put(a, k)
        }
        b.shade.done(); for (const q of b.lod) q.done()
      })
    },
  }
}
