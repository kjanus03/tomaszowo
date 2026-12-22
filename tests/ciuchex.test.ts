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
test('who has been knocked out does not go on advertising', () => { const { w, c } = make(), b = spawn(w, 3, -9, 0); expect(c.say(b, 0)).not.toBeNull(); c.lieDown(); for (let t = 100; t < 400; t += 50) expect(c.say(b, t)).toBeNull() })
test('a bottle that hits a courier is answered at once', () => {
  const { w, c } = make(), b = spawn(w, 3, -9, 0), q = c.people[2]; c.say(b, 0)
  expect(c.struck(q.x, q.y, q.z + 3)).toBe(false); expect(c.struck(q.x + 2, q.y, q.z + 1)).toBe(false); expect(c.struck(q.x, q.y, q.z + 1.2)).toBe(true)
  const l = c.say(b, 0.5)!; expect(CIUCHEX.hit).toContain(l.text); expect(l.who).toBe(2)
})
test('back doors that stand open are in the way too, and the way between them is free', () => {
  const { w } = make()
  for (const x of [298.85, 301.15]) expect(w.blocked(x, -3.4, 0.05)).toBe(true); expect(w.blocked(300, -3.4, 0.05)).toBe(false)
})

test('in a fight the three at the first van turn on the rider and shoot; the van between them is cover, but not for long: they come round; the others keep out of it', () => {
  const { w, c } = make(), b = spawn(w, 2, -14, 0); c.fight(); let shots = 0; for (let k = 0; k < 600; k++) shots += c.step(b, 1 / 60, 0).length; expect(shots).toBeGreaterThan(3); expect(shots).toBeLessThan(20)
  for (const q of c.people.slice(0, 3)) if (q.act === 'aim' && q.mood < 0.8) expect(Math.cos(q.heading + q.look - Math.atan2(-(b.x - q.x), b.y - q.y))).toBeGreaterThan(0.9)
  for (const q of c.people.slice(3)) expect(q.state).toBe('stand')
  const hid = spawn(w, 0, 6, 0); c.fight(); let soon = 0, late = 0; for (let k = 0; k < 900; k++) { const n = c.step(hid, 1 / 60, 0).length; if (k < 60) soon += n; else late += n } expect(soon).toBe(0); expect(late).toBeGreaterThan(0)
  const far = spawn(w, 0, -80, 0); let away = 0; for (let k = 0; k < 600; k++) away += c.step(far, 1 / 60, 0).length; expect(away).toBe(0)
})
test('they miss a fast rider more often than one who stands still', () => {
  const rate = (v: number) => { const { w, c } = make(), b = spawn(w, 2, -14, 0); c.fight(); let n = 0, hit = 0; for (let k = 0; k < 6000; k++) for (const s of c.step(b, 1 / 60, v)) { n++; if (s.hit) hit++ } return hit / n }
  const still = rate(0), fast = rate(15); expect(still).toBeGreaterThan(0.35); expect(fast).toBeLessThan(still * 0.6)
})
test('two bullets put a courier down; with all three down the fight is won; a beating starts it again', () => {
  const { c } = make(); c.fight(); const [b2, a, d] = c.people
  expect(c.shot(a.x, a.y, a.z + 3)).toBeNull(); expect(c.shot(a.x, a.y, a.z + 1.2)).toBe('hit'); expect(c.shot(a.x, a.y, a.z + 1.2)).toBe('down'); expect(a.state).toBe('down'); expect(c.shot(a.x, a.y, a.z + 1.2)).toBeNull()
  for (const q of [b2, d]) for (let k = 0; k < 3; k++) c.shot(q.x, q.y, q.z + 1)
  expect(c.won).toBe(true)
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

// what a bullet does, and what they do about it
const fight = (seconds: number, each: (t: number, c: Couriers, b: ReturnType<typeof spawn>) => void, at: [number, number] = [2, -14]) => { const { w, c } = make(), b = spawn(w, ...at, 0); c.fight(); for (let t = 0; t < seconds && !c.won; t += 1 / 60) { c.step(b, 1 / 60, 0); each(t, c, b) } return { w, c, b } }
test('a bullet throws him back and stops him for a moment; the last one lifts him off his feet, and he lies where he lands', () => {
  const { c, w } = make(), b = spawn(w, 2, -14, 0); c.fight(); const q = c.people[1], x = q.x, y = q.y; expect(c.shot(q.x, q.y, q.z + 1.2, [0, -1])).toBe('hit'); expect(q.stun).toBeGreaterThan(0.2); let shots = 0
  for (let t = 0; t < 0.3; t += 1 / 60) shots += c.step(b, 1 / 60).filter(s => s.who === 1).length; expect(shots).toBe(0); expect(Math.hypot(q.x - x, q.y - y)).toBeGreaterThan(0.25)
  const x1 = q.x, y1 = q.y; expect(c.shot(q.x, q.y, q.z + 1.2, [0, -1])).toBe('down'); let high = 0; for (let t = 0; t < 2; t += 1 / 60) { c.step(b, 1 / 60); high = Math.max(high, q.z - w.ground(q.x, q.y)) } expect(high).toBeGreaterThan(0.15); expect(q.z).toBeCloseTo(w.ground(q.x, q.y), 2); const gone = Math.hypot(q.x - x1, q.y - y1); expect(gone).toBeGreaterThan(0.5); expect(gone).toBeLessThan(4)
})
test('they do not stand still: they run from one place round the van to the next, never through it, and never far from it', () => {
  const seen = [0, 1, 2].map(() => new Set<string>()); let ran = 0; const { c, w } = fight(25, (_t, c, b) => { c.people.slice(0, 3).forEach((q, k) => { seen[k].add(`${Math.round(q.x)},${Math.round(q.y)}`); if (q.act === 'run') ran++; expect(Math.hypot(q.x, q.y)).toBeLessThan(9); expect(Math.abs(q.x) < 2.6 && Math.abs(q.y) < 0.9).toBe(false) }); b.x = 14 * Math.sin(_t * 0.8); b.y = -14 * Math.cos(_t * 0.8) })
  expect(ran).toBeGreaterThan(60); expect(seen.filter(s => s.size > 3).length).toBeGreaterThanOrEqual(2); expect(c.fighting).toBe(true); expect(w).toBeDefined()
})
test('after a few shots one of them has to reload, ducks, and says so; nobody shoots while he runs or ducks', () => {
  let ducked = 0, wrong = 0; const said: string[] = []; const { w, c } = make(), b = spawn(w, 2, -13, 0); c.fight(); for (let t = 0; t < 40; t += 1 / 60) { const was = c.people.map(q => q.act), s = c.step(b, 1 / 60); for (const q of s) if (was[q.who] !== 'aim') wrong++; ducked += c.people.filter(q => q.act === 'duck').length; const l = c.say(b, t); if (l) said.push(l.text) }
  expect(ducked).toBeGreaterThan(30); expect(wrong).toBe(0); expect(said.some(l => CIUCHEX.reload.includes(l))).toBe(true)
})
test('whoever is ridden down at speed is out; slowly he is only pushed aside', () => {
  const { w, c } = make(), q = c.people[0], b = { ...spawn(w, q.x, q.y - 0.5, 0), vf: 12 }; c.fight(); c.step(b, 1 / 60, 12); expect(q.state).toBe('down'); expect(c.events.splice(0).some(e => e.kind === 'ram' && e.who === 0)).toBe(true)
  const p = make(), r = p.c.people[0], s = { ...spawn(p.w, r.x, r.y - 0.4, 0), vf: 2 }; p.c.fight(); for (let k = 0; k < 20; k++) p.c.step(s, 1 / 60, 2); expect(r.state).toBe('aim'); expect(Math.hypot(r.x - s.x, r.y - s.y)).toBeGreaterThan(0.55)
})
test('a good shot needs time for the three of them: longer than before, not an age', () => {
  let shots = 0, wait = 0, ammo = 6, end = 0; const { w, c } = make(), b = spawn(w, 0, -13, 0); c.fight()
  for (let t = 0; t < 90 && !c.won; t += 1 / 60) {   // rides round the van and shoots at the nearest one in sight
    const a = t * 0.75; Object.assign(b, { x: 13 * Math.sin(a), y: -13 * Math.cos(a) }); c.step(b, 1 / 60, 10); wait -= 1 / 60; end = t; if (wait > 0) continue
    const q = c.targets.filter(q => q.z > -9).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0]; if (!q) continue; const d: [number, number] = [q.x - b.x, q.y - b.y]; trace(w, b.x, b.y, 1.3, d[0], d[1], q.z - 1.3, 60, (x, y, z) => !!c.shot(x, y, z, d)); shots++; wait = --ammo ? 0.45 : 1.6; if (!ammo) ammo = 6
  }
  expect(c.won).toBe(true); expect(end).toBeGreaterThan(6); expect(end).toBeLessThan(40); expect(shots).toBeGreaterThan(6)
})
test('after the fight everything is as it was: they stand at home again, and are in the way there', () => { const { w, c } = make(), home = c.people.map(q => [q.x, q.y]); const b = spawn(w, 2, -14, 0); c.fight(); for (let t = 0; t < 12; t += 1 / 60) c.step(b, 1 / 60); c.calm(); c.people.forEach((q, k) => { expect([q.x, q.y]).toEqual(home[k]); expect(w.blocked(q.x, q.y, 0.05)).toBe(true) }) })
