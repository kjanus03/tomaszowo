/** Every value that decides how the game feels. Metres, seconds, radians. */
export const TUNE = {
  drive: { push: 11, top: 24, offTop: 12, offPush: 0.8, offDrag: 8, brake: 16, coast: 1.5, reverse: 3, reversePush: 5 },
  gears: { at: [6.5, 11, 15.5, 20], cut: 0.2, time: 0.12 },
  grip: { road: 18, off: 8, slide: 1.6, catch: 0.15, keep: 0.85, slideMin: 3 },
  lean: { max: 0.85, perSpeed: 0.1, stiff: 190, damp: 18 },
  /** `slow` and `fast`: turn in radians per second at full lean, at `from` and at top speed; below `full` m/s it fades out. */
  turn: { slow: 2.5, fast: 1.65, from: 9, full: 4, slide: 1.1, slipMax: 0.95, air: 0.35 },
  /** While the player does not steer against it, the bike leans away from obstacles less than `ahead` seconds off. */
  dodge: { from: 6, ahead: 0.6, rate: 1.1 },
  spring: { stiff: 180, damp: 14, land: 0.16, throttle: 0.28, max: 0.16 },
  air: { gravity: 14, popRise: 0.04, popSpeed: 6, pop: 0.11, drop: 0.15, minUp: 1.2, landForce: 1 },
  /** `hard`: head-on speed that throws the rider; `round`: how far to the side a tree, post or corner may be slipped past; `slip`: what that costs; `free`: seconds of pushing in vain before the bike is set free */
  wall: { climb: 0.45, bounce: 0.15, keep: 0.94, hard: 20, again: 0.3, veer: 5, round: 1.3, slip: 0.82, free: 0.8 },
  crash: { time: 1.1, slideDrag: 9, keep: 0.35 },
  camera: { follow: 0.18, back: [4.6, 5.6], up: [1.95, 1.45], ahead: 6, fov: [50, 76], fovTime: 0.22, roll: 0.16, accel: 0.045, shake: [0.28, 0.06], fade: 1.8, fixedFov: 60 },
  loose: { bikeMass: 420, radius: 0.75, up: [2, 4], upFrom: 5, bounce: 0.35, spin: 9, friction: 5 },
  bottle: { speed: 14, up: 3.2, pause: 0.35, max: 12, fence: 2.2, house: 12, knock: 2.5 },
  people: { count: 40, near: 140, far: 180, mass: 60, dodge: 0.6, leap: 5.5, scary: 5, down: 2.5, angry: 3 },
  feel: {
    person: { stop: [40, 70], trauma: [0.2, 0.5], volume: [0.5, 1] },
    shift: { stop: [0, 0], trauma: [0.04, 0.04], volume: [0.15, 0.15] },
    land: { stop: [0, 40], trauma: [0.06, 0.45], volume: [0.2, 0.9] },
    loose: { stop: [40, 70], trauma: [0.2, 0.5], volume: [0.5, 1] },
    wall: { stop: [50, 90], trauma: [0.25, 0.7], volume: [0.4, 1] },
    throw: { stop: [120, 120], trauma: [1, 1], volume: [1, 1] },
    recover: { stop: [0, 0], trauma: [0, 0], volume: [0.3, 0.3] },
  },
  slow: { time: 0.4, scale: 0.25 },
  engine: { low: 55, high: 210 },
}
