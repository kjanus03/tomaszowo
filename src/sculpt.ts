/** Soft bodies out of limbs that melt into one another: the skin where the field of all of them is zero (surface nets). Rules only. */
export interface Limb { a: number[]; b: number[]; ra: number; rb: number; col: number[]; bone: number }
export interface Skin { v: { p: number[]; n: number[]; c: number[]; b: [number, number]; w: [number, number] }[]; i: number[] }

const reach = (q: Limb, x: number, y: number, z: number) => {
  const dx = q.b[0] - q.a[0], dy = q.b[1] - q.a[1], dz = q.b[2] - q.a[2], l = dx * dx + dy * dy + dz * dz, t = l < 1e-12 ? 0 : Math.min(1, Math.max(0, ((x - q.a[0]) * dx + (y - q.a[1]) * dy + (z - q.a[2]) * dz) / l))
  return Math.hypot(x - q.a[0] - dx * t, y - q.a[1] - dy * t, z - q.a[2] - dz * t) - (q.ra + (q.rb - q.ra) * t)
}
/** `cell`: how fine; `melt`: over which distance two limbs flow together. */
export function sculpt(limbs: Limb[], cell: number, melt: number): Skin {
  const field = (x: number, y: number, z: number) => { let d = 1e9; for (const q of limbs) { const e = reach(q, x, y, z), h = Math.max(melt - Math.abs(d - e), 0) / melt; d = Math.min(d, e) - h * h * melt * 0.25 } return d }
  const lo = [0, 1, 2].map(k => Math.min(...limbs.flatMap(q => [q.a[k] - q.ra, q.b[k] - q.rb])) - 2.5 * cell), hi = [0, 1, 2].map(k => Math.max(...limbs.flatMap(q => [q.a[k] + q.ra, q.b[k] + q.rb])) + 2.5 * cell), n = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / cell) + 1)
  const at = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k), f = new Float32Array(n[0] * n[1] * n[2]), point = (k: number, i: number) => lo[k] + i * cell
  // blocks of 4 x 4 x 4: far from the skin one look at the middle is enough, and near it only the limbs around count
  const B = 4, half = cell * (B - 1) * 0.87, all = limbs
  for (let c = 0; c < n[2]; c += B) for (let b = 0; b < n[1]; b += B) for (let a = 0; a < n[0]; a += B) {
    const x = point(0, a + 1.5), y = point(1, b + 1.5), z = point(2, c + 1.5); limbs = all; const d = field(x, y, z), far = Math.abs(d) > half + melt; if (!far) limbs = all.filter(q => reach(q, x, y, z) < d + 2 * half + 2 * melt)
    for (let k = c; k < Math.min(c + B, n[2]); k++) for (let j = b; j < Math.min(b + B, n[1]); j++) for (let i = a; i < Math.min(a + B, n[0]); i++) f[at(i, j, k)] = far ? d : field(point(0, i), point(1, j), point(2, k))
  }
  limbs = all
  const id = new Int32Array(f.length).fill(-1), v: Skin['v'] = [], idx: number[] = [], C = [0, 1, 2, 3, 4, 5, 6, 7].map(c => [c & 1, c >> 1 & 1, c >> 2 & 1])
  const bones = Math.max(...limbs.map(q => q.bone)) + 1, near = new Float64Array(bones)
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const s = C.map(c => f[at(i + c[0], j + c[1], k + c[2])]); let inside = 0; for (const q of s) if (q < 0) inside++; if (!inside || inside === 8) continue
    const p = [0, 0, 0]; let m = 0; for (let a = 0; a < 8; a++) for (const e of [1, 2, 4]) { const b = a | e; if (a & e || s[a] < 0 === s[b] < 0) continue; const t = s[a] / (s[a] - s[b]); m++; for (let c = 0; c < 3; c++) p[c] += C[a][c] + (C[b][c] - C[a][c]) * t }
    const q = [point(0, i + p[0] / m), point(1, j + p[1] / m), point(2, k + p[2] / m)], e = cell * 0.5; limbs = all.filter(o => reach(o, q[0], q[1], q[2]) < melt * 1.6 + cell); const g = [field(q[0] + e, q[1], q[2]) - field(q[0] - e, q[1], q[2]), field(q[0], q[1] + e, q[2]) - field(q[0], q[1] - e, q[2]), field(q[0], q[1], q[2] + e) - field(q[0], q[1], q[2] - e)], l = Math.hypot(...g) || 1
    // colour of what is nearest, and the two bones that hold this spot
    near.fill(1e9); let sum = 0; const c = [0, 0, 0]; for (const o of limbs) { const d = reach(o, q[0], q[1], q[2]), w = Math.exp(-Math.max(-0.02, d) / (melt * 0.22)); sum += w; for (let x = 0; x < 3; x++) c[x] += o.col[x] * w; near[o.bone] = Math.min(near[o.bone], d) }
    let b0 = 0, b1 = -1; for (let b = 1; b < bones; b++) if (near[b] < near[b0]) { b1 = b0; b0 = b } else if (b1 < 0 || near[b] < near[b1]) b1 = b; if (b1 < 0) b1 = b0; const w1 = b1 === b0 ? 0 : 1 / (1 + Math.exp((near[b1] - near[b0]) / (melt * 0.35)))
    limbs = all; id[at(i, j, k)] = v.length; v.push({ p: q, n: g.map(x => x / l), c: c.map(x => x / sum), b: [b0, b1], w: [1 - w1, w1] })
  }
  // one quad round every edge of the grid that goes through the skin
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const s = f[at(i, j, k)] < 0
    for (const [d, q] of [[[1, 0, 0], [[0, 0, 0], [0, -1, 0], [0, -1, -1], [0, 0, -1]]], [[0, 1, 0], [[0, 0, 0], [0, 0, -1], [-1, 0, -1], [-1, 0, 0]]], [[0, 0, 1], [[0, 0, 0], [-1, 0, 0], [-1, -1, 0], [0, -1, 0]]]] as [number[], number[][]][]) {
      if (f[at(i + d[0], j + d[1], k + d[2])] < 0 === s) continue; const [a, b, c, e] = q.map(o => id[at(i + o[0], j + o[1], k + o[2])]); if (s) idx.push(a, b, c, a, c, e); else idx.push(a, c, b, a, e, c)
    }
  }
  return { v, i: idx }
}
