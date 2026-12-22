/** `?cast`: everybody in a row on the grass, to look at them. Only for whoever makes the game. */
import * as THREE from 'three'
import { Human, type People } from './cast'
import type { Uniforms } from './scene'

export function studio(people: People, shared: Uniforms, scene: THREE.Scene, casters: THREE.Object3D, at: (k: number) => [number, number, number], heading: number) {
  const all = Object.entries(people).map(([name, f], k) => { const h = new Human(shared).dress(f), [x, y, z] = at(k); h.group.position.set(x, y, z); h.group.rotation.z = heading; scene.add(h.group); casters.add(h.shadow); if (name === 'dark') h.glow(1); return { h, name } })
  return { all, draw(t: number, dt: number, pose: string) { all.forEach(({ h }, k) => { h.detail(5); h.pose({ state: (pose === 'squat' || pose === 'talk' ? 'stand' : pose || 'stand') as 'stand', t: t + k, phase: pose === 'walk' ? t * 4.4 + k : k * 1.3, stride: pose === 'walk' ? 1 : 0, squat: pose === 'squat', look: 0, timer: 0 }, dt); if (pose === 'talk') h.say(1) }) } }
}
