import { expect, test } from 'vitest'
import { IMPACT, Sidearm } from '../src/sidearm'

test('a hit is felt more than a miss, and a knock-out more than a hit, in everything', () => { for (const k of ['freeze', 'trauma', 'sparks', 'dust', 'loud'] as const) { expect(IMPACT.hit[k], k).toBeGreaterThan(IMPACT.miss[k]); expect(IMPACT.down[k], k).toBeGreaterThan(IMPACT.hit[k]) } expect(IMPACT.miss.freeze).toBe(0); expect(IMPACT.down.freeze).toBeLessThan(150) })
test('the arm is up at once, points where the bullet goes, kicks, and comes down a moment after the last shot', () => {
  const s = new Sidearm({ matrixAutoUpdate: true } as never); expect(s.aim.k).toBe(0); s.fire(0.3); expect(s.aim).toMatchObject({ yaw: 0.3, kick: 1 }); expect(s.aim.k).toBeGreaterThan(0.7); for (let t = 0; t < 0.5; t += 1 / 60) s.step(1 / 60); expect(s.aim.k).toBeGreaterThan(0.95); expect(s.aim.kick).toBeLessThan(0.05); for (let t = 0; t < 1.6; t += 1 / 60) s.step(1 / 60); expect(s.aim.k).toBe(0)
})
