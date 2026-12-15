import { beforeEach, expect, test } from 'vitest'
import { DT, spawn, type Bike } from '../src/bike'
import { Dark } from '../src/dark'
import { road } from './helpers'

const w = road(); let b: Bike, d: Dark
beforeEach(() => { b = spawn(w, 0, 100, 0); d = new Dark({ x: 0, y: 0, z: 0, heading: 0 }) })
const at = (y: number, s = 4) => { b.y = y; const out: (string | null)[] = []; for (let t = 0; t < s; t += DT) { const e = d.step(b, DT); if (e) out.push(e) } return out }

test('the aura is felt from 32 m and is full at 6 m', () => { at(40); expect(d.aura).toBe(0); let last = 0; for (const y of [30, 22, 14, 6]) { at(y); expect(d.aura).toBeGreaterThan(last); last = d.aura } expect(last).toBeGreaterThan(0.95) })
test('the aura comes and goes slowly, never at once', () => { b.y = 5; d.step(b, DT); expect(d.aura).toBeLessThan(0.1) })
test('he cannot be touched: he vanishes once and the bike keeps its speed', () => { b.vf = 15; expect(at(2)).toEqual(['vanish']); expect(d.here).toBe(false); expect(b.vf).toBe(15); expect(at(20)).toEqual([]) })
test('he is back only when the rider is far away', () => { at(2); at(44); expect(d.here).toBe(false); expect(at(46)).toEqual(['return']); expect(d.here).toBe(true) })
test('the aura fades when he is gone', () => { at(3); at(2); at(2, 6); expect(d.aura).toBeLessThan(0.05) })
test('a bottle makes him vanish too', () => { at(10); expect(d.struck(0.1, 0.1, 1)).toBe(true); expect(at(10)).toEqual(['vanish']); expect(d.struck(0, 0, 1)).toBe(false) })
test('his eyes follow the rider, but his neck is human', () => { b.x = 10; at(0.1, 2); expect(d.look).toBeLessThan(-0.9); expect(d.look).toBeGreaterThanOrEqual(-1.2) })
