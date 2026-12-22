/** The parts of the night the player walks himself, as Kamil: keys in, people and camera out. What can happen in them is in `night.ts`. */
import * as THREE from 'three'
import { clamp } from './frame'
import { Eyes, Flight, Haunt, Hunt, type NightPlan, Walker, Way } from './night'
import type { Machines } from './hill'
import { DEVICES, goodDog, NIGHTS } from './quests'
import type { Stage } from './stage'
import type { Line } from './story'
import type { Witnesses } from './witnesses'
import type { World } from './world'

export type Part = 'flee' | 'jurek' | 'kids' | 'rockyta' | 'skinder' | 'garage' | 'trail' | 'plugs'
type XY = [number, number]
export interface Stagehands {
  say(l: Line, seconds?: number): void; sound(name: string, k?: number): void; shake(k: number): void; flash(k: number): void
  /** the clock and what to do, null puts it away */ when(clock: string | null, task?: string, hint?: string): void
  cam(text: string | null): void; pin(at: XY | null, up?: number): void; busy(): boolean
  /** what is still running on the hill, while Domel is there */ machines(): Machines | null
  /** lightning, just now */ bolt(): boolean
}
const TASK: Record<Part, string> = { flee: 'Biegnij. Z Shiftem szybciej.', jurek: 'Idź do światła.', kids: 'Od latarni do latarni. One nie znoszą światła.', rockyta: 'Uspokój psy. E głaszcze.', skinder: 'UCIEKAJ!', garage: 'Garaż 14. Masz klucz.', trail: 'Dom z kamerami!', plugs: 'Znajdź, kto tam krzyczy.' }
const FOUND = 'Wyłącz maszyny.'
const facing = (a: XY, b: XY) => Math.atan2(-(b[0] - a[0]), b[1] - a[1])

export class Played {
  part: Part | null = null; readonly walker: Walker; van: { x: number; y: number; heading: number } | null = null
  private way: Way | null = null; private flight: Flight | null = null; private haunt: Haunt | null = null; private hunt: Hunt | null = null; private eyes: Eyes; private t = 0; private lines: Line[] = []; private cues: number[] = []; private near = 0; private pos = new THREE.Vector3(); private look = new THREE.Vector3(); private cut = true; private step2 = 0; private next = 0; private touched = 0; private eye = 0
  constructor(private o: Stagehands, private stage: Stage, private folk: Witnesses, private plan: NightPlan, private world: World) { this.walker = new Walker(world, 0, 0, 0); this.eyes = new Eyes(world, plan.trail.cameras) }

  /** Domel's own part: the hill, and three machines that somebody left running. */
  private climb() { const q = this.plan0, w = this.walker, D = this.stage.domel; w.place(q.x + 5.2, q.y - 1.4, 1.35); D.put({ x: w.x, y: w.y, heading: w.heading }); this.way = new Way([[q.x, q.y]], 0.1); this.lines = []; this.cues = []; this.done = 0; this.o.when('4:04', TASK.plugs, 'W A S D  idź     Shift  biegnij     E  wyłącz     Esc  pomiń'); this.o.cam(null) }
  /** the top of the hill */ plan0 = { x: 0, y: 0 }
  begin(part: Part) {
    if (part === 'plugs') { this.part = part; this.t = this.step2 = this.near = 0; this.cut = true; this.flight = this.haunt = this.hunt = null; this.van = null; this.climb(); return }
    const N = this.plan, w = this.walker, K = this.stage.kamil, f = this.folk, W = NIGHTS[part === 'flee' ? 'watch' : part === 'garage' ? 'trail' : part].walk; this.part = part; this.t = this.step2 = 0; this.cut = true; this.near = this.touched = 0; this.next = 2; this.flight = this.haunt = this.hunt = null; this.van = null; let from: XY, way: XY[], reach = 3.5
    if (part === 'flee') { from = N.flee.from; way = [...N.flee.way, N.flee.to]; this.lines = [W[0], W[1]]; this.cues = [0.4, 5.5] }
    else if (part === 'jurek') { from = N.jurek.from; way = [...N.jurek.way, N.jurek.to]; reach = 4.2; this.lines = [...W]; this.cues = [3.4, 11] }
    else if (part === 'kids') { from = N.kids.meet; way = [...N.kids.lamps.slice(0, -1), N.kids.to]; reach = 3.6; this.lines = [...W]; this.cues = [2, 6.5, 15] }
    else if (part === 'rockyta') { from = N.rockyta.from; way = [N.rockyta.to]; reach = 4; this.lines = [...W]; this.cues = [0.9, 4.2] }
    else if (part === 'skinder') { from = N.skinder.from; way = [...N.skinder.way, N.skinder.to]; reach = 5; this.lines = [...W]; this.cues = [1.5, 6.5, 11, 15.5] }
    else if (part === 'garage') { from = N.trail.from; way = [N.trail.garage]; reach = 2.6; this.lines = [W[0]]; this.cues = [1.6] }
    else { from = N.trail.garage; way = [...N.trail.way, N.trail.to]; reach = 4; this.lines = [W[1]]; this.cues = [1.2] }
    this.way = new Way(way, reach); w.place(from[0], from[1], facing(from, way[0])); K.put({ x: w.x, y: w.y, heading: w.heading })
    if (part === 'flee') { const d = this.stage.domel; this.flight = new Flight(this.world, w.x + Math.sin(w.heading) * 2.4 - Math.cos(w.heading) * 1.9, w.y - Math.cos(w.heading) * 2.4 - Math.sin(w.heading) * 1.9); d.put({ x: this.flight.x, y: this.flight.y, heading: w.heading }) }
    if (part === 'kids') { this.haunt = new Haunt(N.kids.lamps); this.haunt.ghosts.forEach((g, k) => f.ghosts[k].put({ x: g.x, y: g.y, heading: 0 })); f.storm.set(1) }
    if (part === 'rockyta') { f.pack.dogs.forEach((d, k) => { d.calm = false; [d.x, d.y] = N.rockyta.dogs[k]; d.home = N.rockyta.dogs[k] }); f.packOn = true; f.rockyta.put({ x: N.rockyta.stands[0], y: N.rockyta.stands[1], heading: facing(N.rockyta.stands, N.rockyta.from) }) }
    if (part === 'skinder' || part === 'trail') {
      const back = (r: number, s: number): XY => [w.x + Math.sin(w.heading) * r + Math.cos(w.heading) * s, w.y - Math.cos(w.heading) * r + Math.sin(w.heading) * s]; const line = [from, ...way]; if (part === 'skinder') line.unshift([N.skinder.van[0], N.skinder.van[1]]); else line.unshift(N.trail.from)
      this.hunt = new Hunt(this.world, part === 'skinder' ? N.skinder.men : [back(15, -1.4), back(17, 1.4), back(19, 0)], line, part === 'skinder' ? 15 : 24); this.van = this.hunt.van; this.hunt.men.forEach((m, k) => f.men[k].put({ x: m.x, y: m.y, heading: m.heading })); this.o.sound('motor')
    }
    this.o.when(NIGHTS[part === 'flee' ? 'watch' : part === 'garage' ? 'trail' : part].clock, TASK[part], 'W A S D  idź     Shift  biegnij     Esc  pomiń'); this.o.cam(null)
  }
  end() { this.part = null; this.flight = this.haunt = this.hunt = null; this.van = null; this.way = null; this.o.when(null); this.o.pin(null); this.o.cam(null); this.folk.packOn = false; this.stage.kamil.pace = 0 }

  /** One frame. True when this part is over. */
  step(dt: number, input: { held(c: string): boolean; pressed(c: string): boolean }): boolean {
    const p = this.part, w = this.walker, K = p === 'plugs' ? this.stage.domel : this.stage.kamil, f = this.folk; if (!p || !this.way) return true
    const on = (...c: string[]) => c.some(k => input.held(k)) ? 1 : 0, keys = { turn: on('KeyA', 'ArrowLeft') - on('KeyD', 'ArrowRight'), go: on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), run: !!on('ShiftLeft', 'ShiftRight') }, E = input.pressed('KeyE') || input.pressed('Space')
    this.t += dt; for (let left = dt; left > 1e-6; left -= 1 / 60) { const h = Math.min(left, 1 / 60); w.step(keys, h); this.others(h) }
    K.x = w.x; K.y = w.y; K.heading = w.heading; K.pace = Math.abs(w.v); K.look = null; this.step2 += Math.abs(w.v) * dt; if (this.step2 > (w.v > 3.4 ? 1.35 : 0.8)) { this.step2 = 0; this.o.sound('foot', this.world.paved(w.x, w.y) ? 1 : 0) }
    if (this.lines.length && this.t >= this.cues[0] && !this.o.busy()) { this.o.say(this.lines.shift()!); this.cues.shift() }
    if (p === 'plugs') return this.pull(E, dt)
    const goal = this.way.next; this.o.pin(p === 'rockyta' && f.pack.left ? null : goal, p === 'jurek' ? 1.4 : 2.3)

    if (p === 'jurek') { this.next -= dt; if (this.next < 0) { this.next = 2.3 + Math.random() * 0.7; f.flash = 0.16; this.o.sound('flash', clamp(1.15 - Math.hypot(f.jurek.x - w.x, f.jurek.y - w.y) / 75, 0.2, 1)) } }
    if (p === 'kids') { this.next -= dt; if (this.next < 0) { this.next = 4 + Math.random() * 4; this.o.sound('thunder'); this.o.flash(0.45) } }
    if (p === 'rockyta') {
      const at = f.pack.reachable(w.x, w.y); this.o.when(NIGHTS.rockyta.clock, f.pack.left ? at ? 'Naciśnij E, aby pogłaskać' : TASK.rockyta : 'Idź do Rockyty.'); if (E && at) { const d = f.pack.stroke(w.x, w.y)!; w.heading = facing([w.x, w.y], [d.x, d.y]); K.act('pet', 1.1); w.held = 1.1; this.o.sound('pet'); this.lines = []; this.o.say(goodDog(f.pack.dogs.indexOf(d), f.pack.left)) } if (f.pack.left) return false
    }
    if (p === 'garage' || p === 'trail') { const k = this.eyes.step(w.x, w.y, dt); if (k !== this.eye) { this.eye = k; this.o.sound('static') } const s = p === 'garage' ? 32 + this.t * 0.5 : 48 + this.t * 0.9; this.o.cam(`KAM ${k + 1}   20.06.1999   03:${s >= 60 ? 33 : 32}:${String(Math.floor(s % 60)).padStart(2, '0')}`) }
    if (this.way.step(w.x, w.y) === 'done') return true; if (goal && this.way.next !== goal && p === 'kids') this.o.sound('lamp'); return false
  }
  /** E switches off the one in reach; with every machine two of the ghosts are gone. True when it is quiet. */
  private pull(E: boolean, dt: number) {
    const q = this.o.machines(), w = this.walker, D = this.stage.domel; if (!q) return true; const found = q.search(w.x, w.y, dt); if (found) { this.o.sound('found'); this.o.shake(0.25) }
    const at = q.reach(w.x, w.y), n = q.list.length, known = q.list.some(m => m.seen); this.o.when('4:04', at ? 'Naciśnij E, aby wyłączyć' : known ? `${FOUND} ${n - q.left}/${n}` : TASK.plugs)
    const next = q.hint(w.x, w.y); this.o.pin(next ? [next.x, next.y] : null, next?.kind === 'smoke' ? 1.3 : 2.9)
    // in the light of a bolt one of them stands right in front of him
    const near = this.folk.ghosts.find(g => g.here); if (this.o.bolt() && near && !w.held) { this.close = 0.55; const s = Math.sin(w.heading), c = Math.cos(w.heading); near.x = w.x - s * 5.2 + c * 0.9; near.y = w.y + c * 5.2 + s * 0.9; near.heading = facing([near.x, near.y], [w.x, w.y]); this.o.sound('ghost') } this.close = Math.max(0, this.close - dt)
    if (E && at && !w.held) { const k = q.off(w.x, w.y)!; w.heading = facing([w.x, w.y], [at.x, at.y]); w.held = 0.7; D.grip = new THREE.Vector3(at.x, at.y, this.world.ground(at.x, at.y) + 0.5); D.act('snatch', 0.8); this.o.sound('unplug'); this.o.say(DEVICES[k]); this.folk.ghosts.slice((n - q.left - 1) * 2, (n - q.left) * 2).forEach(g => g.leave()); this.done = 0 }
    this.folk.ghosts.forEach((g, k) => { const a = this.t * 0.16 * (k % 2 ? 1 : -1) + k * 1.05, r = 9.5 + 2.5 * Math.sin(this.t * 0.3 + k * 2); if (!g.here || g === near && this.close > 0) return; g.x = (this.plan0.x + w.x) / 2 + Math.cos(a) * r; g.y = (this.plan0.y + w.y) / 2 + Math.sin(a) * r; g.heading = facing([g.x, g.y], [w.x, w.y]) })
    this.done += dt; return !q.left && this.done > 3.2
  }
  private done = 0; private close = 0
  private others(dt: number) {
    const w = this.walker, f = this.folk, D = this.stage.domel
    if (this.flight) { const q = this.flight; if (q.step(w, dt) === 'fell') { D.state = 'down'; this.o.sound('fall'); this.lines = [NIGHTS.watch.walk[2]]; this.cues = [this.t + 0.7] } D.x = q.x; D.y = q.y; D.heading = q.heading; D.pace = q.down ? 0 : q.v }
    if (this.haunt) { const r = this.haunt.step(w, dt); this.haunt.ghosts.forEach((g, k) => { const a = f.ghosts[k]; a.x = g.x; a.y = g.y; a.heading = g.heading; a.pace = g.v * 0.35 }); if (r === 'touched') { this.touched++; this.o.sound('ghost'); this.o.shake(0.5); if (!this.o.busy()) this.o.say(NIGHTS.kids.walk[this.touched % 2 ? 0 : 2], 1.6) } }
    if (this.part === 'rockyta') { if (f.pack.step(w, dt).barks) this.o.sound('bark') }
    if (this.hunt) { const r = this.hunt.step(w, dt); this.hunt.men.forEach((m, k) => { const a = f.men[k]; a.x = m.x; a.y = m.y; a.heading = m.heading; a.pace = m.v }); if (r === 'caught') { for (const m of this.hunt.men) { const d = Math.hypot(m.x - w.x, m.y - w.y) || 1, k = Math.max(0, 6.5 - d); m.x += (m.x - w.x) / d * k * 0.9; m.y += (m.y - w.y) / d * k * 0.9; m.v = 0 } w.held = 0; w.v = 6; this.o.sound('grab'); this.o.shake(0.7) } }
  }
  /** The camera: behind his back, or one of those on the walls. */
  view(out: THREE.PerspectiveCamera, dt: number) {
    const w = this.walker, z = this.world.floor(w.x, w.y), s = Math.sin(w.heading), c = Math.cos(w.heading)
    if (this.part === 'garage' || this.part === 'trail') { const [x, y, h] = this.plan.trail.cameras[this.eyes.now < 0 ? 0 : this.eyes.now], d = Math.hypot(w.x - x, w.y - y); this.pos.set(x, y, this.world.ground(x, y) + h); this.look.set(w.x, w.y, z + 1.0); out.position.copy(this.pos); out.up.set(0, 0, 1); out.lookAt(this.look); out.fov = clamp(2 * Math.atan(3.4 / Math.max(4, d)) * 57.3, 17, 56); this.cut = true; return }
    let back = 3.5; for (let r = 0.8; r <= back; r += 0.3) if (this.world.solid(w.x + s * r + c * 0.45, w.y - c * r + s * 0.45)) { back = Math.max(0.9, r - 0.35); break } const run = clamp((w.v - 3) / 2.4, 0, 1), k = this.cut ? 1 : 1 - Math.exp(-dt / 0.10); this.near += (back - this.near) * (this.cut || back < this.near ? 1 : 1 - Math.exp(-dt / 0.4)); const q = this.near
    this.pos.lerp(this.a.set(w.x + s * q + c * 0.45, w.y - c * q + s * 0.45, z + 1.72 - 0.18 * run + 0.10 * q), k); this.look.lerp(this.a.set(w.x - s * 5, w.y + c * 5, z + 1.15), this.cut ? 1 : 1 - Math.exp(-dt / 0.13)); this.cut = false; const b = Math.sin(this.t * 10.5) * 0.028 * run, e = Math.sin(this.t * 1.2) * 0.012
    out.position.set(this.pos.x, this.pos.y, this.pos.z + Math.abs(b)); out.up.set(0, 0, 1); out.lookAt(this.look.x + e, this.look.y - e, this.look.z + b * 0.5); out.fov = 56 + 9 * run
  }
  private a = new THREE.Vector3()
}
