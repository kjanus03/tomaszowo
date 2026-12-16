import * as THREE from 'three'
import { expect, test } from 'vitest'
import { ARM, reach } from '../src/reach'

const up = new THREE.Matrix4(), fore = new THREE.Matrix4(), V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const hand = (s: 1 | -1, to: THREE.Vector3) => { reach(up, fore, V(0.2 * s, 0, 0.5), to, s); const a = ARM(s); return { elbow: V(...a.upper).applyMatrix4(up), elbow2: V(0, 0, 0).applyMatrix4(fore), hand: V(...a.fore).applyMatrix4(fore) } }
test('the hand arrives at any point in reach and the elbow holds together', () => { for (const s of [1, -1] as const) for (const p of [V(0.2 * s, 0.36, 0.12), V(0, 0.2, 0.66), V(-0.1 * s, 0.3, 0.2)]) { const q = hand(s, p); expect(q.hand.distanceTo(p)).toBeLessThan(0.01); expect(q.elbow.distanceTo(q.elbow2)).toBeLessThan(0.001) } })
test('a point out of reach is pointed at with a straight arm', () => { const q = hand(1, V(0.2, 3, 0.5)); expect(q.hand.y).toBeGreaterThan(0.5); expect(q.hand.y).toBeLessThan(0.62); expect(Number.isFinite(q.hand.x)).toBe(true) })
test('the elbow points down and out', () => { const q = hand(1, V(0.02, 0.2, 0.66)); expect(q.elbow.z).toBeLessThan(0.5); expect(q.elbow.x).toBeGreaterThan(0.15) })
