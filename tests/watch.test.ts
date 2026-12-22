import * as THREE from 'three'
import { expect, test } from 'vitest'
import { J, type Pose, REST, RELEASE, Rig } from '../src/rig'
import { Watch } from '../src/watch'

const at = (r: Rig, k: keyof typeof J) => r.where(k, new THREE.Vector3()), base: Pose = { state: 'stand', t: 1, phase: 0, stride: 0, squat: false, look: 0, timer: 0 }
/** Plays a movement that takes `secs`, and calls `each` with how far it is. */
const play = (r: Rig, p: Partial<Pose>, secs: number, each: (k: number) => void = () => {}) => { const n = Math.round(secs * 60); for (let i = 0; i <= n; i++) { r.pose({ ...base, ...p, t: 1 + i / 60, timer: i / n }, 1 / 60); each(i / n) } }

test('somebody who looks at his watch holds the left wrist up in front of him and his head down', () => { const r = new Rig(); play(r, {}, 1); const chin = at(r, 'lids').y; play(r, { state: 'show' }, 1); const h = at(r, 'handL'); expect(h.y).toBeGreaterThan(0.25); expect(h.z).toBeGreaterThan(1.05); expect(at(r, 'lids').y).toBeGreaterThan(chin) })
test('a thief\'s right hand goes to the wrist of the other, and comes back to his chest with what it took', () => {
  const r = new Rig(), grip = new THREE.Vector3(0.16, 0.52, 1.17); play(r, {}, 1); let best = 9; play(r, { state: 'snatch', grip }, 0.8, () => { best = Math.min(best, at(r, 'handR').distanceTo(grip)) })
  expect(best).toBeLessThan(0.03); const h = at(r, 'handR'); expect(h.y).toBeLessThan(0.36); expect(h.z).toBeGreaterThan(1.1); play(r, { state: 'clutch' }, 0.3); expect(at(r, 'handR').distanceTo(h)).toBeLessThan(0.08)
})
test('a throw goes back behind the shoulder and then far forward; the hand lets go while it moves forward', () => {
  const r = new Rig(); play(r, {}, 1); let back = 9, front = -9, before = 0, go = 0, prev = 0; play(r, { state: 'hurl' }, 0.9, k => { const y = at(r, 'handR').y; if (k < RELEASE) back = Math.min(back, y); else front = Math.max(front, y); if (k >= RELEASE && before < RELEASE) go = (y - prev) * 60; before = k; prev = y })
  expect(back).toBeLessThan(-0.12); expect(front).toBeGreaterThan(0.45); expect(go).toBeGreaterThan(2.5); expect(at(r, 'footL').z).toBeLessThan(REST[J.footL][2] + 0.15)
})
test('the watch goes from the wrist to the hand, flies glinting far into the field and is gone in the grass', () => {
  const w = new Watch(), ground = () => 5; expect(w.where).toBe('none'); w.wear(); expect(w.where).toBe('wrist'); w.take(); expect(w.where).toBe('hand')
  w.x = 1; w.y = 2; w.z = 7; w.hurl(0.6, 0.8); expect(w.where).toBe('air'); let glints = 0, t = 0, high = 0, lost = 0; while (t < 4 && w.where === 'air') { const r = w.step(1 / 60, ground); if (r === 'glint') glints++; if (r === 'lost') lost++; high = Math.max(high, w.z); t += 1 / 60 }
  expect(w.where).toBe('grass'); expect(lost).toBe(1); expect(t).toBeLessThan(2.6); expect(high).toBeGreaterThan(8.5); const d = Math.hypot(w.x - 1, w.y - 2); expect(d).toBeGreaterThan(16); expect((w.x - 1) / d).toBeCloseTo(0.6, 3); expect(glints).toBeGreaterThan(3); expect(w.step(1 / 60, ground)).toBeNull()
})

test('thrown at something it gets there in the given time, bounces off and falls', () => {
  const w = new Watch(); w.wear(); Object.assign(w, { x: 1, y: 2, z: 1.6 }); w.aim(7, 4, 1.4, 0.7); expect(w.where).toBe('air'); let t = 0, r: string | null = null; while (r !== 'hit' && t < 3) { r = w.step(1 / 120, () => 0); t += 1 / 120 } expect(t).toBeCloseTo(0.7, 1); expect(Math.hypot(w.x - 7, w.y - 4, w.z - 1.4)).toBeLessThan(0.15)
  while (r !== 'lost' && t < 9) { r = w.step(1 / 120, () => 0); t += 1 / 120 } expect(w.where).toBe('grass'); expect(Math.hypot(w.x - 7, w.y - 4)).toBeLessThan(3)
})
