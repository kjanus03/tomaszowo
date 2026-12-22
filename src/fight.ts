/** What a bullet does to somebody who can take two of them: he is thrown back, he staggers, or he flies. Nobody bleeds. Rules only. */
import type { World } from './world'

/** `act`: what he does while he fights; `stun`: seconds left of a stagger; `rounds` until he has to reload */
export interface Fighter { x: number; y: number; z: number; heading: number; state: string; hp: number; cool: number; vx: number; vy: number; vz: number; stun: number; act: 'aim' | 'run' | 'duck' | 'hit'; rounds: number }
export const FRESH = { vx: 0, vy: 0, vz: 0, stun: 0, act: 'aim' as const, rounds: 4 }
export const STUN = 0.42
const PUSH = 2.9, FLY = 4.6, UP = 2.6, G = 9.8

/** A bullet that goes along `dir` meets him. */
export function strike(q: Fighter, dir: readonly [number, number] = [-Math.sin(q.heading), Math.cos(q.heading)].map(k => -k) as [number, number]): 'hit' | 'down' {
  const l = Math.hypot(dir[0], dir[1]) || 1, x = dir[0] / l, y = dir[1] / l; q.hp--
  if (q.hp > 0) { Object.assign(q, { vx: x * PUSH, vy: y * PUSH, stun: STUN, act: 'hit' }); q.cool = Math.max(q.cool, 0.7); return 'hit' }
  Object.assign(q, { state: 'down', vx: x * FLY, vy: y * FLY, vz: UP, heading: Math.atan2(x, -y) }); return 'down'   // falls on his back, facing whoever shot
}
/** Carries him as far as he was thrown. `keep` says where he may be. */
export function carry(q: Fighter, w: World, dt: number, keep: (x: number, y: number) => boolean = () => true) {
  const x = q.x + q.vx * dt, y = q.y + q.vy * dt; if ((q.vx || q.vy) && !w.blocked(x, y, 0.22) && keep(x, y)) { q.x = x; q.y = y } else { q.vx *= -0.2; q.vy *= -0.2 }
  const f = w.floor(q.x, q.y); q.vz -= G * dt; q.z += q.vz * dt; if (q.z <= f) { q.z = f; q.vz = q.vz < -2 ? -q.vz * 0.28 : 0; const k = Math.exp(-dt * (q.state === 'down' ? 4 : 7)); q.vx *= k; q.vy *= k } if (Math.hypot(q.vx, q.vy) < 0.05) q.vx = q.vy = 0
}
