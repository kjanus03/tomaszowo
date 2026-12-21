/** Bullets as streaks of light that are gone in a tenth of a second. */
import * as THREE from 'three'

export function tracerModel(n = 24) {
  const pos = new Float32Array(n * 6), col = new Float32Array(n * 6), life = new Float32Array(n), g = new THREE.BufferGeometry(); let next = 0
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const mesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); mesh.frustumCulled = false
  return {
    mesh,
    add(x0: number, y0: number, z0: number, x: number, y: number, z: number) { const k = next++ % n; pos.set([x0, y0, z0, x, y, z], k * 6); life[k] = 1; g.attributes.position.needsUpdate = true },
    update(dt: number) {
      let any = false; for (let k = 0; k < n; k++) { if (!life[k]) continue; any = true; life[k] = Math.max(0, life[k] - dt / 0.1); const c = life[k] ** 1.5; col.set([1.6 * c, 1.3 * c, 0.7 * c, 0.5 * c, 0.3 * c, 0.1 * c], k * 6) }
      if (any) g.attributes.color.needsUpdate = true; mesh.visible = any
    },
  }
}
