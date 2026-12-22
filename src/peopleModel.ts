/** Who the villagers are made of: which body, which colours, how they stand. */
import * as THREE from 'three'
import { type Dye, Human, type People } from './cast'
import type { Kind, Look, Person } from './people'
import type { Uniforms } from './scene'

type RGB = number[]
/** hair as multipliers of grey strands, skin as a tint of the photograph */
export const HAIR: RGB[] = [[150, 108, 78], [92, 74, 66], [214, 158, 96], [255, 214, 140], [236, 232, 226], [196, 104, 62]], SKIN: RGB[] = [[255, 250, 246], [250, 236, 224], [255, 246, 240], [244, 226, 208]]
const TRACK: RGB[] = [[44, 56, 118], [40, 40, 46], [30, 116, 86], [172, 38, 48], [52, 98, 196], [118, 120, 128]], TEE: RGB[] = [[52, 52, 58], [214, 70, 46], [240, 182, 46], [62, 138, 100], [246, 244, 236], [132, 74, 146]], PLAID: RGB[] = [[232, 62, 52], [78, 150, 112], [92, 112, 196], [236, 160, 70], [196, 70, 104], [140, 140, 146]]
const HOOD: RGB[] = [[86, 92, 104], [170, 48, 44], [48, 80, 142], [64, 100, 74], [150, 152, 156]], COAT: RGB[] = [[122, 72, 92], [86, 102, 134], [128, 108, 80], [96, 122, 96], [140, 90, 72], [102, 96, 112]], BRIGHT: RGB[] = [[255, 118, 158], [255, 188, 66], [98, 190, 216], [176, 220, 98], [250, 250, 246], [196, 132, 222]], CAP: RGB[] = [[196, 44, 40], [40, 42, 52], [48, 92, 170], [236, 236, 230], [66, 110, 76]]
/** Which of the cast plays somebody who looks like that. `k` tells apart two with the same look. */
export function casting(q: Look, k = 0): { who: string; dye: Dye; size: number } {
  const hair = HAIR[q.hair === 4 ? 1 : q.hair], skin = SKIN[q.skin], size = 0.965 + 0.06 * (((k * 0.618) % 1) + q.height - 1), pick = (...a: string[]) => a[(k + q.top) % a.length], as = (who: string, dye: Dye) => ({ who, size, dye: { skin, hair, ...dye } })
  const play: Record<Kind, () => ReturnType<typeof as>> = {
    hoodie: () => as(pick('camp1', 'camp5', 'camp3'), { top: HOOD[q.top % 5], extra: q.hat ? HOOD[q.top % 5] : CAP[q.hat] }), tracksuit: () => as(pick('lad0', 'camp4'), { top: TRACK[q.top], bottom: TRACK[q.top] }), skater: () => as('camp2', { top: TEE[q.top], extra: CAP[(q.top + q.hat) % 5] }),
    grunge: () => as(pick('camp0', 'camp6'), { top: PLAID[q.top] }), dad: () => as(pick('dad0', 'dad1'), { top: q.top % 2 ? [255, 255, 255] : COAT[q.top].map(c => Math.min(255, c * 1.7)), hair: q.hat < 2 ? [120, 112, 104] : hair }), gran: () => as(pick('gran0', 'gran1'), { top: COAT[q.top].map(c => Math.min(255, c * 1.6)), bottom: COAT[(q.top + 2) % 6], hair: [240, 236, 230], extra: BRIGHT[(q.hat + q.top) % 6].map(c => c * 0.9) }),
    girl: () => as(pick('girl0', 'girl1'), { top: BRIGHT[q.top] }), football: () => as(pick('lad0', 'camp4'), { top: q.top % 2 ? [226, 38, 44] : [250, 250, 248], bottom: q.top % 2 ? [250, 250, 248] : [226, 38, 44] }),
  }
  return play[q.kind]()
}
/** A turn of the head toward somebody, 0 when that is behind the back. */
export function glance(q: { x: number; y: number; heading: number }, to: { x: number; y: number }, far = 22, most = 1.9) { const a = Math.atan2(-(to.x - q.x), to.y - q.y) - q.heading, l = Math.atan2(Math.sin(a), Math.cos(a)); return Math.hypot(to.x - q.x, to.y - q.y) < far && Math.abs(l) < most ? Math.max(-1.1, Math.min(1.1, l)) : 0 }

/** Draws the villagers; those further than 170 m or without a shadow on screen are skipped. */
export function peopleModels(list: Person[], shared: Uniforms) {
  let turn = 0; const late = list.map(() => 0), group = new THREE.Group(), shadow = new THREE.Group(), all = list.map(() => { const h = new Human(shared); group.add(h.group); shadow.add(h.shadow); return h })
  return {
    group, shadow, all,
    dress(people: People) { list.forEach((q, k) => { const c = casting(q.look, k); all[k].dress(people[c.who], c.dye, c.size) }) },
    /** Nobody poses behind the camera, and far away only in every third frame. */
    draw(bike: { x: number; y: number }, camera: THREE.Camera, t: number, dt: number) {
      const e = camera.matrixWorld.elements, l = Math.hypot(e[8], e[9]) || 1; turn++
      list.forEach((q, k) => {
        const p = all[k], dx = q.x - e[12], dy = q.y - e[13], d = Math.hypot(dx, dy), seen = d < 170 && (d < 9 || -(dx * e[8] + dy * e[9]) / l > -2); p.show(seen, d < 45 && (seen || d < 25)); late[k] += dt; if (!seen && d > 25 || d > 38 && (turn + k) % 3) return
        const own = late[k]; late[k] = 0
        q.phase += q.speed * own * 4.1 / q.look.height; p.group.position.set(q.x, q.y, q.z); p.group.rotation.z = q.heading; p.detail(d)
        p.pose({ state: q.state, t: t + k * 3.7, phase: q.speed > 0.05 ? q.phase : k * 1.7, stride: Math.min(1, q.speed / 1.1) * (q.look.kind === 'gran' ? 0.55 : 1), squat: q.look.squats, look: glance(q, bike), timer: q.timer }, own)
      })
    },
  }
}
