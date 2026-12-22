/** Domel's pistol: down his belt while he rides, in his hand for as long as he shoots. And what a bullet does to the screen, by what it met: feedback belongs to success, a miss gets less than a hit
 *  (loud feedback for the act itself lowers the feeling of being good at it: Kao et al., CHI 2024). */
import * as THREE from 'three'
import type { Human } from './cast'
import { J } from './rig'

export type Met = 'miss' | 'hit' | 'down'
/** ms the world stands still, how much the camera shakes, how many sparks and how much dust, how loud, how long time runs slow after it */
export const IMPACT: Record<Met, { freeze: number; trauma: number; sparks: number; dust: number; loud: number; slow: number }> = {
  miss: { freeze: 0, trauma: 0, sparks: 4, dust: 2, loud: 0.35, slow: 0 }, hit: { freeze: 60, trauma: 0.12, sparks: 9, dust: 9, loud: 0.8, slow: 0 }, down: { freeze: 110, trauma: 0.32, sparks: 20, dust: 16, loud: 1, slow: 0.16 },
}
/** What the arm does: `k` 0 to 1 how far it is up, `yaw` where it points from straight ahead, `kick` 1 at the shot. */
export interface Aim { k: number; yaw: number; kick: number }
const HOLD = 0.9
const BELT = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.2, 0, -0.25)).setPosition(0.13, -0.125, 0.06)
export class Sidearm {
  readonly aim: Aim = { k: 0, yaw: 0, kick: 0 }; private left = 0; private m = new THREE.Matrix4()
  constructor(readonly mesh: THREE.Mesh) { mesh.matrixAutoUpdate = false; mesh.visible = false; mesh.frustumCulled = false }
  /** `yaw`: from straight ahead, left positive. The arm is up before the bullet leaves. */
  fire(yaw: number) { this.left = HOLD; this.aim.k = Math.max(this.aim.k, 0.8); this.aim.yaw = yaw; this.aim.kick = 1 }
  step(dt: number) { this.left = Math.max(0, this.left - dt); const a = this.aim, up = this.left > 0; a.k += ((up ? 1 : 0) - a.k) * (1 - Math.exp(-dt / (up ? 0.03 : 0.13))); if (a.k < 0.01) a.k = 0; a.kick *= Math.exp(-dt / 0.075) }
  /** After the rider has been posed: into his hand, or behind his belt. */
  draw(h: Human | null, hand: 'L' | 'R', on: boolean) {
    this.mesh.visible = on && !!h; if (!this.mesh.visible) return
    if (this.aim.k > 0.15) h!.hold(hand, this.mesh.matrix); else this.mesh.matrix.multiplyMatrices(h!.group.matrixWorld, this.m.copy(h!.rig.m[J.hips])).multiply(BELT); this.mesh.matrixWorldNeedsUpdate = true
  }
}
