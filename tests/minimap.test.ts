import { expect, test } from 'vitest'
import { project, Redraw, rim, streetNames } from '../src/minimap'

test('the player is in the centre', () => expect(project(5, 7, { cx: 5, cy: 7, heading: 1, scale: 1, size: 190 })).toEqual([95, 95]))
test('what is ahead is up', () => { const [x, y] = project(-10, 0, { cx: 0, cy: 0, heading: Math.PI / 2, scale: 1, size: 190 }); expect(x).toBeCloseTo(95); expect(y).toBeCloseTo(85) })
test('north is up on the full map', () => expect(project(0, 10, { cx: 0, cy: 0, heading: 0, scale: 2, size: 400 })).toEqual([200, 180]))
test('a far point sits on the rim, a near one stays put', () => {
  const [x, y] = rim([395, 95], 190, 15); expect(x).toBeCloseTo(175); expect(y).toBeCloseTo(95)
  expect(rim([100, 90], 190, 15)).toEqual([100, 90])
})
test('every street is named once, along its longest visible piece and never upside down', () => {
  const roads = [
    { name: 'Leśna', width: 5, xy: [[0, 0], [10, 0]] }, { name: 'Leśna', width: 5, xy: [[10, 0], [-90, 0]] },
    { name: 'Daleka', width: 5, xy: [[2000, 0], [2500, 0]] }, { name: null, width: 5, xy: [[0, 0], [0, 50]] },
  ] as any
  const n = streetNames(roads, { x0: -500, y0: -410, x1: 700, y1: 550 })
  expect(n).toHaveLength(1); expect(n[0]).toMatchObject({ name: 'Leśna', x: -40, y: 0 }); expect(Math.abs(n[0].angle)).toBeLessThanOrEqual(Math.PI / 2)
})
test('the map is drawn again only after a visible change, at most 30 times a second', () => {
  const r = new Redraw(), b = { x: 0, y: 0, heading: 0 }
  expect(r.due(b, 0, 'small')).toBe(true); expect(r.due(b, 1, 'small')).toBe(false)
  expect(r.due({ ...b, x: 2 }, 1.01, 'small')).toBe(true); expect(r.due({ ...b, x: 4 }, 1.02, 'small')).toBe(false); expect(r.due({ ...b, x: 4 }, 1.05, 'small')).toBe(true)
  expect(r.due({ ...b, x: 4, heading: 0.1 }, 2, 'small')).toBe(true); expect(r.due({ ...b, x: 4, heading: 0.1 }, 2.001, 'full')).toBe(true)
})
