/** Two-bone arm: finds the elbow so that the hand comes to rest on a point. All in the frame of the body: x right, y front, z up. */
import * as THREE from 'three'

/** From the shoulder to the elbow and from the elbow to the palm, arm hanging down; `s` -1 left, 1 right. */
export const ARM = (s: 1 | -1) => ({ upper: [s * 0.035, 0, -0.27] as const, fore: [-s * 0.005, 0.083, -0.285] as const })
const U = Math.hypot(0.035, 0.27), F = Math.hypot(0.005, 0.083, 0.285)
const d = new THREE.Vector3(), pole = new THREE.Vector3(), elbow = new THREE.Vector3(), from = new THREE.Vector3(), q = new THREE.Quaternion(), hand = new THREE.Vector3()

export function reach(upper: THREE.Matrix4, fore: THREE.Matrix4, shoulder: THREE.Vector3, to: THREE.Vector3, s: 1 | -1) {
  d.copy(to).sub(shoulder); const l = Math.min(Math.max(d.length(), 0.08), U + F - 0.004); d.normalize()
  pole.set(s * 1.1, -0.3, -1); pole.addScaledVector(d, -pole.dot(d)).normalize()
  const along = (U * U - F * F + l * l) / (2 * l), off = Math.sqrt(Math.max(0, U * U - along * along)), { upper: a, fore: b } = ARM(s)
  elbow.copy(shoulder).addScaledVector(d, along).addScaledVector(pole, off); hand.copy(shoulder).addScaledVector(d, l)
  upper.makeRotationFromQuaternion(q.setFromUnitVectors(from.set(...a).normalize(), d.copy(elbow).sub(shoulder).normalize())).setPosition(shoulder)
  fore.makeRotationFromQuaternion(q.setFromUnitVectors(from.set(...b).normalize(), d.copy(hand).sub(elbow).normalize())).setPosition(elbow)
}
