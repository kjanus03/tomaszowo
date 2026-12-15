import { expect, test } from 'vitest'
import { Governor, LEVELS } from '../src/quality'

const run = (g: Governor, ms: number, seconds: number) => { for (let t = 0; t < seconds; t += ms / 1000) g.update(ms / 1000) }

test('slow frames lower the quality one step at a time', () => { const g = new Governor(); run(g, 34, 2.5); expect(g.level).toBe(1); run(g, 30, 2); expect(g.level).toBe(2); run(g, 26, 60); expect(g.level).toBe(LEVELS.length - 1) })
test('60 fps keeps full quality', () => { const g = new Governor(); run(g, 16.7, 30); expect(g.level).toBe(0) })
test('quality returns after 10 good seconds', () => { const g = new Governor(); run(g, 30, 2.5); run(g, 16.7, 8); expect(g.level).toBe(1); run(g, 16.7, 4); expect(g.level).toBe(0) })
test('after a failed try it waits longer', () => {
  const g = new Governor(); run(g, 30, 2.5); run(g, 16.7, 12); expect(g.level).toBe(0); run(g, 30, 2.5); run(g, 16.7, 2); const low = g.level
  expect(low).toBeGreaterThan(0); run(g, 16.7, 14); expect(g.level).toBe(low); run(g, 16.7, 10); expect(g.level).toBeLessThan(low)
})
test('a pause in a hidden tab is not a slow frame', () => { const g = new Governor(); for (let i = 0; i < 20; i++) g.update(5); expect(g.level).toBe(0) })
test('a capped display ends at full quality, not at the lowest', () => {
  const g = new Governor(); let low = 0
  for (let t = 0; t < 120; t += 1 / 40) { g.update(1 / 40); if (t > 20 && g.level > 0) low++ }   // 40 fps whatever is drawn
  expect(g.level).toBe(0); expect(low).toBe(0)
})
test('a slow graphics card still gets the lower steps', () => {
  const g = new Governor(), cost = [0.05, 0.044, 0.038, 0.026, 0.0185]; let t = 0
  while (t < 60) { const dt = cost[g.level]; g.update(dt); t += dt }
  expect(g.level).toBe(4)
})
