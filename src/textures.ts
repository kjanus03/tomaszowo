/** Textures made in the browser: noise, leaves, grass. Same recipes as viewer/geom.py. */
import * as THREE from 'three'

export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const normal = (r: () => number) => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(6.28318 * r())

/** Four channels of tiling noise at four sizes, mean 0.5, deviation 0.19. */
export function noiseTexture(n = 512) {
  const out = new Uint8Array(n * n * 4), r = rng(5)
  for (const [c, sigma] of [0.7, 1.6, 4, 9].entries()) {
    let a = Float32Array.from({ length: n * n }, () => normal(r)); const R = Math.ceil(sigma * 3), k = Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-((i - R) ** 2) / (2 * sigma * sigma)))
    for (const along of [1, n]) {
      const b = new Float32Array(n * n)
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let s = 0; for (let q = -R; q <= R; q++) s += k[q + R] * (along === 1 ? a[i * n + ((j + q + n) % n)] : a[((i + q + n) % n) * n + j]); b[i * n + j] = s }
      a = b
    }
    let sq = 0; for (const v of a) sq += v * v; const sd = Math.sqrt(sq / a.length)
    for (let i = 0; i < a.length; i++) out[i * 4 + c] = Math.max(0, Math.min(255, (a[i] / sd * 0.19 + 0.5) * 255))
  }
  const t = new THREE.DataTexture(out, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t
}

function drawn(n: number, empty: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true })!; draw(g)
  const im = g.getImageData(0, 0, n, n), d = im.data, out = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, k = ((n - 1 - y) * n + x) * 4, a = d[i + 3] > 100; out[k] = out[k + 1] = out[k + 2] = a ? d[i] : empty; out[k + 3] = a ? 255 : 0 }
  const t = new THREE.DataTexture(out, n, n, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t
}
const grey = (s: number) => { const v = Math.max(0, Math.min(255, Math.round(s))); return `rgb(${v},${v},${v})` }

/** R = brightness, A = coverage. Birch (2): hanging strands; 1 and 3: needles; 0: leafy twigs. */
export function leafTexture(species: number, n = 512) {
  const r = rng(11 + species), rad = n * 0.47, needle = species === 1 || species === 3
  return drawn(n, 120, g => {
    const leaf = (x: number, y: number, a: number, b: number, t: number, s: number) => { g.fillStyle = grey(s); g.beginPath(); g.ellipse(x, y, a, b, t, 0, 6.2832); g.fill() }
    if (species === 2) {
      for (let k = 0; k < 58; k++) {
        const x = (0.06 + 0.88 * r()) * n, y0 = (0.02 + 0.48 * r()) * n, L = (0.22 + 0.28 * r()) * n, b = normal(r) * 22, s0 = r()
        for (let i = 0; i < 26; i++) for (let j = 0; j < 2; j++) { const q = i / 25; leaf(x + b * q * q + normal(r) * 8, y0 + L * q + normal(r) * 4, 7, 4, 1.57 + normal(r) * 0.87, 85 + 80 * s0 + 80 * r()) }
      }
      return
    }
    g.lineWidth = 2
    for (let k = 0; k < 46; k++) {
      const t = r() * 6.283, L = rad * (0.55 + 0.45 * r()), bend = normal(r) * 0.5, s0 = r(), m = needle ? 24 : 17
      for (let i = 0; i < m; i++) {
        const q = 0.12 + 0.88 * i / (m - 1), x = n / 2 + L * q * Math.cos(t + bend * q), y = n / 2 + L * q * Math.sin(t + bend * q), s = 70 + 95 * s0 + 70 * r()
        if (needle) for (const side of [-1, 0, 1]) { const e = t + bend * q + side * 0.75 + normal(r) * 0.2, l = 15 + 9 * r(); g.strokeStyle = grey(s); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * Math.cos(e), y + l * Math.sin(e)); g.stroke() }
        else for (let j = 0; j < 2; j++) leaf(x + normal(r) * 9, y + normal(r) * 9, 9, 5, r() * 6.283, s)
      }
    }
  })
}

export function grassTexture(n = 128) {
  const r = rng(9)
  return drawn(n, 160, g => { g.lineCap = 'round'; for (let k = 0; k < 34; k++) { const x = (0.08 + 0.84 * r()) * n, h = (0.45 + 0.52 * r()) * n, b = normal(r) * 14; g.strokeStyle = grey(110 + 125 * r()); for (let i = 0; i < 7; i++) { const p = i / 7, q = (i + 1) / 7; g.lineWidth = i < 3 ? 3 : i < 6 ? 2 : 1; g.beginPath(); g.moveTo(x + b * p * p, n - 1 - h * p); g.lineTo(x + b * q * q, n - 1 - h * q); g.stroke() } } })
}
