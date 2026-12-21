/** A slow campfire song on an acoustic guitar. The strings are computed once (Karplus-Strong); there are no audio files. */
import type { Sound } from './sound'

/** Steps that went by while the page was blocked. */
export const missed = (next: number, now: number, length: number) => next >= now ? 0 : Math.ceil((now - next) / length - 1e-9)

const EIGHTH = 60 / 92 / 2
/** MIDI notes from the lowest string up */
export const CHORDS = [[45, 52, 57, 60, 64], [41, 48, 53, 57, 60, 65], [48, 52, 55, 60, 64], [43, 47, 50, 55, 59, 67], [40, 47, 52, 55, 59, 64]]
const SONG = [0, 0, 1, 2, 0, 0, 1, 3, 2, 3, 0, 1, 2, 3, 4, 4], PATTERN = 'D..DU.UD'
export const STRUM_STEPS = SONG.length * 8
export interface Stroke { chord: number; up: boolean; loud: number }

export function strum(step: number): Stroke | null {
  const s = step % STRUM_STEPS, beat = s & 7, c = PATTERN[beat]
  return c === '.' ? null : { chord: SONG[s >> 3], up: c === 'U', loud: beat === 0 ? 1 : c === 'U' ? 0.5 : 0.72 }
}

/** One string: a burst of noise going round a delay line that slowly swallows it. */
export function pluck(hz: number, seconds: number, rate: number, rand: () => number = Math.random) {
  const n = Math.floor(seconds * rate), out = new Float32Array(n), period = rate / hz - 0.5, N = Math.floor(period), frac = period - N, line = new Float32Array(N + 1), keep = 0.996 ** (110 / hz)
  let soft = 0, mean = 0; for (let k = 0; k <= N; k++) { soft += (rand() * 2 - 1 - soft) * 0.55; line[k] = soft; mean += soft / (N + 1) } for (let k = 0; k <= N; k++) line[k] -= mean
  const buf = new Float32Array(n + N + 2); buf.set(line)
  for (let k = N + 1; k < buf.length; k++) { const a = buf[k - N] * (1 - frac) + buf[k - N - 1] * frac, b = k > N + 1 ? buf[k - N - 1] * (1 - frac) + buf[k - N - 2] * frac : a; buf[k] = (a + b) * 0.5 * keep }
  for (let k = 0; k < n; k++) out[k] = buf[k + N + 1] * Math.min(1, (n - k) / (0.2 * n))
  return out
}

export class Campfire {
  private strings = new Map<number, AudioBuffer>(); private next = 0; private step = 0; private crackle = 0; private body: BiquadFilterNode | null = null; private gain!: GainNode; private pan!: StereoPannerNode
  /** the last chord struck, for the hand of the player: 0 none, then up to 1 */
  stroke = 0
  constructor(private sound: Sound) {}

  private note(c: AudioContext, midi: number) { let b = this.strings.get(midi); if (!b) { const q = pluck(440 * 2 ** ((midi - 69) / 12), 2.2, 22050); b = c.createBuffer(1, q.length, 22050); b.copyToChannel(q, 0); this.strings.set(midi, b) } return b }
  private open(c: AudioContext) {
    const f = this.body = c.createBiquadFilter(), wood = c.createBiquadFilter(); f.type = 'peaking'; f.frequency.value = 190; f.gain.value = 5; f.Q.value = 1; wood.type = 'lowpass'; wood.frequency.value = 4200
    this.gain = c.createGain(); this.gain.gain.value = 0; this.pan = c.createStereoPanner(); f.connect(wood).connect(this.gain).connect(this.pan).connect(this.sound.master)
  }

  /** `near` 0 to 1, `side` -1 left to 1 right. Called every frame. */
  update(near: number, side: number, dt: number) {
    this.stroke = Math.max(0, this.stroke - dt / 0.22); const c = this.sound.context; if (!c) return
    if (near <= 0) { if (this.body) this.gain.gain.setTargetAtTime(0, c.currentTime, 0.1); return }
    if (!this.body) this.open(c)
    const t = c.currentTime; this.gain.gain.setTargetAtTime(near ** 2 * 0.62, t, 0.12); this.pan.pan.setTargetAtTime(side * 0.6, t, 0.1)
    if (near > 0.5 && (this.crackle -= dt) < 0) { this.crackle = 0.05 + Math.random() ** 2 * 0.6; this.sound.burst(1500 + Math.random() * 3500, 2, 0.02 + Math.random() * 0.03, (near - 0.5) * (0.12 + 0.3 * Math.random() ** 3)) }
    if (!this.next) { this.next = t + 0.1; this.step = 0 }
    const n = missed(this.next, t, EIGHTH); this.step += n; this.next += n * EIGHTH
    for (; this.next < t + 0.06; this.next += EIGHTH) { const s = strum(this.step++); if (s) this.play(c, s, this.next) }
  }
  private play(c: AudioContext, s: Stroke, t: number) {
    this.stroke = 1; const notes = s.up ? CHORDS[s.chord].slice(-3).reverse() : CHORDS[s.chord]
    notes.forEach((m, k) => { const b = c.createBufferSource(), g = c.createGain(), at = t + k * (s.up ? 0.009 : 0.014) + Math.random() * 0.004; b.buffer = this.note(c, m); g.gain.value = s.loud * (0.8 + 0.3 * Math.random()) * 0.5; b.connect(g).connect(this.body!); b.start(at); g.gain.setTargetAtTime(0, at + 1.1, 0.25); b.stop(at + 2.1) })
  }
}
