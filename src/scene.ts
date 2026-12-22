/** Everything that stands still: terrain, buildings, street furniture, lamps, sky, light and shadow. */
import * as THREE from 'three'
import { lerp, smooth } from './frame'
import type { MeshData, WorldData } from './load'
import { LEVELS } from './quality'
import * as S from './shaders'
import { geometry, lampGeometry, tuftGeometry } from './shapes'
import { grassTexture, noiseTexture } from './textures'
import { buildTrees } from './trees'
import { grove } from './hill'
import { mound, BOUNDS, GRID } from './world'

export type Uniforms = Record<string, THREE.IUniform>
export type Light = 'morning' | 'sunset' | 'night' | 'dream'
/** 21 June from viewer/sky.py at 7:40 (warmed a little), 20:20 and 22:30. */
const LIGHTS: Record<Light, { dir: number[]; sun: number[]; amb: number[]; hor: number[]; zen: number[]; night: number; haze: number }> = {
  morning: { dir: [0.904, 0.123, 0.41], sun: [4.1, 3.12, 2.02], amb: [0.60, 0.72, 0.96], hor: [0.70, 0.82, 0.98], zen: [0.07, 0.25, 0.78], night: 0, haze: 0.17 },
  sunset: { dir: [-0.8626, 0.4921, 0.1177], sun: [3.5, 1.62, 0.62], amb: [0.48, 0.44, 0.60], hor: [1.02, 0.60, 0.38], zen: [0.17, 0.22, 0.50], night: 0, haze: 0.42 },
  /** the night before, as it is remembered: more moon than there was */
  dream: { dir: [0.45, -0.5, 0.74], sun: [0.105, 0.135, 0.215], amb: [0.034, 0.045, 0.082], hor: [0.036, 0.050, 0.098], zen: [0.010, 0.017, 0.046], night: 1, haze: 0.30 },
  night: { dir: [0.45, -0.5, 0.74], sun: [0.034, 0.044, 0.074], amb: [0.011, 0.015, 0.030], hor: [0.013, 0.018, 0.036], zen: [0.003, 0.006, 0.018], night: 1, haze: 0.30 },
}
const SHADOW_SPAN = 120, FAR_TILE = [-1400, -1430, 3000, 3000]

export function material(shared: Uniforms, vs: string, fs: string, own: Uniforms = {}, o: THREE.ShaderMaterialParameters = {}) {
  return new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: { ...shared, ...own }, ...o })
}

function picture(b: ImageBitmap, srgb: boolean, mip = true) {
  const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = mip ? 8 : 1; t.needsUpdate = true; return t
}

/** Regular grid of heights with normals from its slopes. */
function patch(h: (i: number, j: number) => number, rows: number, cols: number, x0: number, y0: number, step: number) {
  const n = rows * cols, p = new Float32Array(n * 3), m = new Float32Array(n * 3), idx = new Uint32Array((rows - 1) * (cols - 1) * 6); let q = 0
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const k = (i * cols + j) * 3, gx = (h(i, j + 1) - h(i, j - 1)) / (2 * step), gy = (h(i + 1, j) - h(i - 1, j)) / (2 * step), l = Math.hypot(gx, gy, 1)
    p.set([x0 + j * step, y0 + i * step, h(i, j)], k); m.set([-gx / l, -gy / l, 1 / l], k)
    if (i < rows - 1 && j < cols - 1) { const a = i * cols + j; idx.set([a, a + 1, a + cols + 1, a, a + cols + 1, a + cols], q); q += 6 }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); return g
}

/** One shared set of buffers, one drawable per 100 m square so that the view can cull it. */
function chunks(m: MeshData, mat: THREE.Material, into: THREE.Object3D) {
  const at = { position: new THREE.BufferAttribute(m.position, 3), normal: new THREE.BufferAttribute(m.normal, 4, true), uvs: new THREE.BufferAttribute(m.uv, 2), color: new THREE.BufferAttribute(m.color, 4, true), info: new THREE.BufferAttribute(m.info, 4) }, index = new THREE.BufferAttribute(m.index, 1)
  for (const c of m.chunks) {
    const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(at)) g.setAttribute(k, a)
    g.setIndex(index); g.setDrawRange(c.start, c.count); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...c.center), c.radius)
    const q = new THREE.Mesh(g, mat); q.matrixAutoUpdate = false; into.add(q)
  }
}

function nearestRoad(d: WorldData, x: number, y: number) {
  let best = Infinity, at = [x + 1, y]
  for (const r of d.map.roads) if (r.name || r.width >= 4) for (let k = 1; k < r.xy.length; k++) {
    const [ax, ay] = r.xy[k - 1], ex = r.xy[k][0] - ax, ey = r.xy[k][1] - ay, t = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey) / Math.max(ex * ex + ey * ey, 1e-6))), cx = ax + ex * t, cy = ay + ey * t, l = Math.hypot(cx - x, cy - y)
    if (l < best) { best = l; at = [cx, cy] }
  }
  return at
}

function instanced(g: THREE.BufferGeometry, ia: Float32Array, ib: Float32Array) {
  const q = new THREE.InstancedBufferGeometry(); q.index = g.index; for (const k of Object.keys(g.attributes)) q.setAttribute(k, g.getAttribute(k))
  q.setAttribute('ia', new THREE.InstancedBufferAttribute(ia, 4)); q.setAttribute('ib', new THREE.InstancedBufferAttribute(ib, 4)); q.instanceCount = ia.length / 4; return q
}

export function buildScene(d: WorldData, renderer: THREE.WebGLRenderer, sheet: THREE.Texture) {
  const scene = new THREE.Scene(), casters = new THREE.Scene(); scene.matrixAutoUpdate = casters.matrixAutoUpdate = false
  const v3 = () => ({ value: new THREE.Vector3() }), num = (value: number) => ({ value })
  const shared: Uniforms = { sunDir: v3(), sunCol: v3(), ambCol: v3(), horCol: v3(), zenCol: v3(), camPos: v3(), headPos: v3(), headDir: v3(), hell: { value: new THREE.Vector4() }, fire: { value: new THREE.Vector4() }, big: num(1), dark: { value: new THREE.Vector3(0, 0, 1e5) }, pit: { value: new THREE.Vector4(0, 0, -1, 0) }, alien: { value: new THREE.Vector4() }, night: num(0), time: num(0), fogD: num(0), haze: num(0), lightmap: { value: picture(d.images.lightmap, false, false) }, noiseTex: { value: noiseTexture() }, shadowTex: { value: null }, shMat: { value: new THREE.Matrix4() } }
  const mat = (vs: string, fs: string, own: Uniforms = {}, o: THREE.ShaderMaterialParameters = {}) => material(shared, vs, fs, own, o)

  // ground
  const splat = { value: new THREE.DataTexture(d.splat, 2400, 1920, THREE.RGBAFormat) as THREE.Texture }, tint = { value: picture(d.images.tint, true) }
  splat.value.magFilter = THREE.LinearFilter; splat.value.minFilter = THREE.LinearMipmapLinearFilter; splat.value.generateMipmaps = true; splat.value.anisotropy = 4; splat.value.needsUpdate = true
  const tile = { value: new THREE.Vector4(...FAR_TILE) }, near = mat(S.VS, S.TERRAIN, { splat, tint, tile, orto: { value: picture(d.images.ortho, true) }, isFar: num(0) }), far = mat(S.VS, S.TERRAIN, { splat, tint, tile, orto: { value: picture(d.images.far, true) }, isFar: num(1) })
  const H = d.world.h, clampI = (i: number, n: number) => Math.min(n - 1, Math.max(0, i)), h = (i: number, j: number) => H[clampI(i, GRID.hRows) * GRID.hCols + clampI(j, GRID.hCols)]
  // The ground comes after what stands on it: most of it is hidden, and it is the dearest thing to draw
  const ground = (g: THREE.BufferGeometry, m: THREE.Material) => { const q = new THREE.Mesh(g, m); q.renderOrder = 3; scene.add(q); return q }, tileOf = (a: number, b: number) => patch((i, j) => h(b * 128 + i, a * 120 + j), 129, 121, BOUNDS.x0 + a * 300, BOUNDS.y0 + b * 320, GRID.step), tiles = [0, 1, 2, 3].map(a => [0, 1, 2].map(b => ground(tileOf(a, b), near)))
  ground(patch((i, j) => d.far[(299 - clampI(i, 150) * 2) * 300 + clampI(j, 150) * 2] - 0.25, 150, 150, -1395, -1425, 20), far)

  // village
  const props = mat(S.VS, S.PROPS, { signs: { value: sheet } }, { side: THREE.DoubleSide }), street = props.clone(); street.uniforms = props.uniforms; street.polygonOffset = true; street.polygonOffsetFactor = -1; street.polygonOffsetUnits = -2
  const depth = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: S.DEPTH_VS, fragmentShader: S.DEPTH_FS, side: THREE.DoubleSide })
  chunks(d.meshes.buildings, mat(S.VS, S.BUILD, { lit: num(1) }, { side: THREE.DoubleSide }), scene)
  for (const n of ['street', 'landmarks']) chunks(d.meshes[n], street, scene)
  for (const m of Object.values(d.meshes)) chunks(m, depth, casters)
  const trees = buildTrees(d.trees, shared, scene, casters)

  // grass around the bike
  const hm = new Uint16Array(H.length), halves = () => { for (let k = 0; k < H.length; k++) hm[k] = THREE.DataUtils.toHalfFloat(H[k]) }; halves(); let flat: (() => void) | null = null
  const hmap = new THREE.DataTexture(hm, GRID.hCols, GRID.hRows, THREE.RedFormat, THREE.HalfFloatType); hmap.magFilter = hmap.minFilter = THREE.LinearFilter; hmap.needsUpdate = true
  const mid = { value: new THREE.Vector2() }, tufts = new THREE.InstancedBufferGeometry(), tuft = tuftGeometry(); tufts.index = tuft.index; for (const k of Object.keys(tuft.attributes)) tufts.setAttribute(k, tuft.getAttribute(k)); tufts.instanceCount = S.GRASS_SIDE ** 2; const rub = { value: new THREE.Vector4() }
  const grass = new THREE.Mesh(tufts, mat(S.GRASS_VS, S.GRASS, { leaf: { value: grassTexture() }, tint, splat, hmap: { value: hmap }, mid, rub }, { side: THREE.DoubleSide })); grass.frustumCulled = false; scene.add(grass)

  // lamps reach towards the nearest street
  const la = new Float32Array(d.lamps.length * 4), lb = new Float32Array(d.lamps.length * 4)
  d.lamps.forEach((l, k) => { const [x, y] = nearestRoad(d, l.x, l.y); la.set([l.x, l.y, l.z, l.h], k * 4); lb.set([Math.atan2(y - l.y, x - l.x), { led: 1, park: 0.6, sodium: 0 }[l.kind], l.on ? 1 : 0, l.kind === 'park' ? 1 : 0], k * 4) })
  const lamps = new THREE.Mesh(instanced(lampGeometry(), la, lb), mat(S.LAMP_VS, S.LAMP, {}, { side: THREE.DoubleSide })); lamps.frustumCulled = false; scene.add(lamps)
  const card = geometry([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x, y, ...Array(14).fill(0)]), [0, 1, 2, 0, 2, 3])
  const glow = new THREE.Mesh(instanced(card, la, lb), mat(S.GLOW_VS, S.GLOW, {}, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glow.frustumCulled = false; glow.renderOrder = 10; scene.add(glow)

  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 12), mat(S.SKY_VS, S.SKY, {}, { side: THREE.BackSide, depthWrite: false })); sky.frustumCulled = false; sky.renderOrder = 5; scene.add(sky)

  // shadow
  const sun = new THREE.OrthographicCamera(-SHADOW_SPAN / 2, SHADOW_SPAN / 2, SHADOW_SPAN / 2, -SHADOW_SPAN / 2, 1, 500); sun.up.set(0, 0, 1); let target: THREE.WebGLRenderTarget, size = 0
  const setShadowSize = (n: number) => { if (n === size) return; size = n; target?.dispose(); const t = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); t.compareFunction = THREE.LessEqualCompare; t.magFilter = t.minFilter = THREE.LinearFilter; target = new THREE.WebGLRenderTarget(n, n, { depthTexture: t }); shared.shadowTex.value = t }
  const aim = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3()
  function shadow(cx: number, cy: number, cz: number) {
    const dir = shared.sunDir.value as THREE.Vector3; sun.position.copy(dir); sun.lookAt(0, 0, 0); sun.matrix.extractBasis(x, y, z); sun.updateMatrix(); sun.matrix.extractBasis(x, y, z)
    aim.set(cx, cy, cz); const tx = SHADOW_SPAN / size, a = aim.dot(x), b = aim.dot(y)   // whole texels, so edges do not swim
    aim.addScaledVector(x, Math.round(a / tx) * tx - a).addScaledVector(y, Math.round(b / tx) * tx - b)
    sun.position.copy(aim).addScaledVector(dir, 230); sun.updateMatrixWorld(); shared.shMat.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse)
    const was = renderer.getRenderTarget(); renderer.setRenderTarget(target); renderer.clear(); renderer.render(casters, sun); renderer.setRenderTarget(was)
  }

  let from = LIGHTS.morning, to = from, now = from, span = 0, gone = 0, last = 0
  function light(k: number) {
    const mix = (a: number[], b: number[]) => a.map((x, i) => lerp(x, b[i], k)); now = { dir: mix(from.dir, to.dir), sun: mix(from.sun, to.sun), amb: mix(from.amb, to.amb), hor: mix(from.hor, to.hor), zen: mix(from.zen, to.zen), night: lerp(from.night, to.night, k), haze: lerp(from.haze, to.haze, k) }
    for (const [n, v] of [['sunDir', now.dir], ['sunCol', now.sun], ['ambCol', now.amb], ['horCol', now.hor], ['zenCol', now.zen]] as const) shared[n].value.set(...v as [number, number, number])
    shared.sunDir.value.normalize(); shared.night.value = now.night; shared.haze.value = now.haze; shared.fogD.value = 0.00042 + 0.0006 * now.night; glow.visible = now.night > 0
  }
  let stems: number[] = []   // nobody walks through the trees on the hill
  let level = LEVELS[0], hill: { x: number; y: number; r: number; h: number } | null = null
  const api = {
    scene, casters, shared, props, depth, trees,
    /** What presses the grass down: x, y, reach, strength. */
    rub: rub.value,
    light: 'morning' as Light,
    /** `seconds`: how long the change takes. */
    setLight(n: Light, seconds = 0) { api.light = n; from = now; to = LIGHTS[n]; span = seconds; gone = 0; light(seconds ? 0 : 1) },
    /** Puts up a hill as a film set, or takes it away: the ground, the grass and whoever walks on it know it. */
    mound(m: { x: number; y: number; r: number; h: number } | null) {
      if (!!m === !!flat) return; const at = m ?? hill!; if (m) { flat = mound(H, m); hill = m; trees.plant(grove().map(t => ({ ...t, x: m.x + t.x, y: m.y + t.y, z: d.world.ground(m.x + t.x, m.y + t.y) }))); stems = grove().filter(t => Math.hypot(t.x, t.y) < 30).flatMap(t => d.world.block(m.x + t.x, m.y + t.y, 0.3)) } else { flat!(); flat = null; trees.plant([]); d.world.unblock(stems.splice(0)) }
      for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) { const x0 = BOUNDS.x0 + a * 300, y0 = BOUNDS.y0 + b * 320; if (at.x + at.r < x0 - 5 || at.x - at.r > x0 + 305 || at.y + at.r < y0 - 5 || at.y - at.r > y0 + 325) continue; const q = tiles[a][b]; q.geometry.dispose(); q.geometry = tileOf(a, b) } halves(); hmap.needsUpdate = true
    },
    setNight(n: number, seconds = 0) { api.setLight(n > 0.5 ? 'night' : 'morning', seconds) },
    setQuality(q: (typeof LEVELS)[number]) { level = q; setShadowSize(q.shadow); grass.visible = q.grass },
    /** Draw the shadow map and place everything that follows the view. `x, y, z` is what the view is about. */
    update(camera: THREE.PerspectiveCamera, t: number, at: { x: number; y: number; z: number }) {
      if (gone < span) { gone += t - last; light(smooth(0, span, gone)) } last = t
      camera.updateMatrixWorld(); const e = camera.matrixWorld.elements, fx = -e[8], fy = -e[9], l = Math.hypot(fx, fy) || 1
      shared.camPos.value.setFromMatrixPosition(camera.matrixWorld); shared.time.value = t
      mid.value.set(at.x + fx / l * 9, at.y + fy / l * 9)
      const cx = at.x + fx / l * SHADOW_SPAN * 0.3, cy = at.y + fy / l * SHADOW_SPAN * 0.3
      trees.update(camera, level.trees, cx, cy, SHADOW_SPAN * 0.72); shadow(cx, cy, at.z)
    },
  }
  api.setLight('morning'); api.setQuality(level); return api
}
export type Village = ReturnType<typeof buildScene>
