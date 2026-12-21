import { expect, test } from 'vitest'
import { spawn, step } from '../src/bike'
import { Couriers } from '../src/ciuchex'
import { CIUCHEX } from '../src/quests'
import { trace } from '../src/gun'
import { road } from './helpers'

// the first van faces east with its open side to the south, the second one far away
const PLAN = { vans: [{ x: 0, y: 0, heading: -Math.PI / 2, open: 'side' }, { x: 300, y: 0, heading: 0, open: 'back' }], couriers: [[0.5, -2.2, 0], [-1, -2.6, 0], [2, -2.1, 0], [300.8, -3.8, 1], [299.2, -3.8, 1]], ads: [] }
const make = () => { const w = road(); return { w, c: new Couriers(PLAN as never, w) } }

test('a van is in the way of the bike and of the car, along its whole length', () => {
  for (const car of [false, true]) for (const x of [-2.2, 0, 2.2]) {
    const { w } = make(), b = spawn(w, x, 12, Math.PI, car); b.vf = 10; let inside = false, met = false; for (let k = 0; k < 240; k++) { step(b, { throttle: 1, steer: 0, slide: false }, w); inside ||= Math.abs(b.x) < 2.6 && Math.abs(b.y) < 0.9; met ||= b.y < 4.5 } expect(inside).toBe(false); expect(met).toBe(true)
  }
})
test('the couriers stand by their van, outside it, looking away from it', () => {
  const { w, c } = make(); expect(c.people.map(q => q.van)).toEqual([0, 0, 0, 1, 1])
  for (const q of c.people) { const v = c.vans[q.van]; expect(Math.hypot(q.x - v.x, q.y - v.y)).toBeLessThan(4.5); expect(w.blocked(q.x, q.y, 0.05)).toBe(true); expect(Math.cos(q.heading - Math.atan2(-(q.x - v.x), q.y - v.y))).toBeGreaterThan(0.3) }
})
test('they turn to watch a rider who comes close, and go back to their business when he is gone', () => {
  const { w, c } = make(), b = spawn(w, 6, -8, 0), q = c.people[0], rest = q.heading
  for (let k = 0; k < 240; k++) c.step(b, 1 / 60); const to = Math.atan2(-(b.x - q.x), b.y - q.y); expect(Math.cos(q.heading + q.look - to)).toBeGreaterThan(0.95)
  b.x = 150; for (let k = 0; k < 600; k++) c.step(b, 1 / 60); expect(Math.cos(q.heading - rest)).toBeGreaterThan(0.99); expect(Math.abs(q.look)).toBeLessThan(0.05)
})
test('near a van they talk now and then, about the Prezes too, and far away they say nothing', () => {
  const { w, c } = make(), b = spawn(w, 3, -9, 0), heard: { text: string; who: number }[] = []
  for (let t = 0; t < 120; t += 0.25) { const l = c.say(b, t); if (l) heard.push(l) }
  expect(heard.length).toBeGreaterThan(5); expect(heard.length).toBeLessThan(16); expect(heard.some(l => /Prezes/.test(l.text))).toBe(true)
  for (const l of heard) { expect(CIUCHEX.near).toContain(l.text); expect(c.people[l.who].van).toBe(0) }
  b.x = 302; b.y = -9; const there = c.say(b, 500); expect(there && c.people[there.who].van).toBe(1)
  b.x = 150; for (let t = 600; t < 700; t += 0.5) expect(c.say(b, t)).toBeNull()
})
test('a bottle that hits a courier is answered at once', () => {
  const { w, c } = make(), b = spawn(w, 3, -9, 0), q = c.people[2]; c.say(b, 0)
  expect(c.struck(q.x, q.y, q.z + 3)).toBe(false); expect(c.struck(q.x + 2, q.y, q.z + 1)).toBe(false); expect(c.struck(q.x, q.y, q.z + 1.2)).toBe(true)
  const l = c.say(b, 0.5)!; expect(CIUCHEX.hit).toContain(l.text); expect(l.who).toBe(2)
})
test('back doors that stand open are in the way too, and the way between them is free', () => {
  const { w } = make()
  for (const x of [298.85, 301.15]) expect(w.blocked(x, -3.4, 0.05)).toBe(true); expect(w.blocked(300, -3.4, 0.05)).toBe(false)
})

test('in a fight the three at the first van turn on the rider and shoot; the van between them is cover; the others keep out of it', () => {
  const { w, c } = make(), b = spawn(w, 2, -14, 0); c.fight(); let shots = 0; for (let k = 0; k < 600; k++) shots += c.step(b, 1 / 60, 0).length; expect(shots).toBeGreaterThan(3); expect(shots).toBeLessThan(20)
  for (const q of c.people.slice(0, 3)) expect(Math.cos(q.heading + q.look - Math.atan2(-(b.x - q.x), b.y - q.y))).toBeGreaterThan(0.95)
  for (const q of c.people.slice(3)) expect(q.state).toBe('stand')
  const hid = spawn(w, 0, 6, 0); let behind = 0; for (let k = 0; k < 600; k++) behind += c.step(hid, 1 / 60, 0).length; expect(behind).toBe(0)
  const far = spawn(w, 0, -80, 0); let away = 0; for (let k = 0; k < 600; k++) away += c.step(far, 1 / 60, 0).length; expect(away).toBe(0)
})
test('they miss a fast rider more often than one who stands still', () => {
  const rate = (v: number) => { const { w, c } = make(), b = spawn(w, 2, -14, 0); c.fight(); let n = 0, hit = 0; for (let k = 0; k < 6000; k++) for (const s of c.step(b, 1 / 60, v)) { n++; if (s.hit) hit++ } return hit / n }
  const still = rate(0), fast = rate(15); expect(still).toBeGreaterThan(0.35); expect(fast).toBeLessThan(still * 0.6)
})
test('two bullets put a courier down; with all three down the fight is won; a beating starts it again', () => {
  const { c } = make(); c.fight(); const [a, b2, d] = c.people
  expect(c.shot(a.x, a.y, a.z + 3)).toBeNull(); expect(c.shot(a.x, a.y, a.z + 1.2)).toBe('hit'); expect(c.shot(a.x, a.y, a.z + 1.2)).toBe('down'); expect(a.state).toBe('down'); expect(c.shot(a.x, a.y, a.z + 1.2)).toBeNull()
  for (const q of [b2, d]) { c.shot(q.x, q.y, q.z + 1); c.shot(q.x, q.y, q.z + 1) } expect(c.won).toBe(true)
  c.again(); expect(c.won).toBe(false); expect(c.people.slice(0, 3).every(q => q.state === 'aim')).toBe(true)
  c.lieDown(); expect(c.people.slice(0, 3).every(q => q.state === 'down')).toBe(true); expect(c.people[3].state).toBe('stand')
})
test('a bullet aimed at a courier finds him, not the ground he stands on, from the open side', () => {
  const { w, c } = make()
  for (const q of c.people.slice(0, 3)) for (let a = 3.5; a < 6; a += 0.3) {   // from the open side, away from the van
    const x0 = q.x + Math.cos(a) * 12, y0 = q.y + Math.sin(a) * 12; if (w.blocked(x0, y0, 0.3) || Math.hypot(x0, y0) < 4) continue
    const r = trace(w, x0, y0, q.z + 1.3, q.x - x0, q.y - y0, -0.15, 60, (x, y, z) => !!c.shot(x, y, z)); expect(r.hit, `${a}`).toBe('target'); c.calm()
  }
})
