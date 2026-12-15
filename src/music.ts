/** An original pop-punk riff for the landing screen, played by oscillators through a distorted amplifier. */
import type { Sound } from './sound'

const EIGHTH = 60 / 172 / 2, BARS = 16
export const STEPS = BARS * 8
// one chord per half bar, MIDI roots; the second half opens up and gets a tune
const ROOTS = [45, 45, 50, 50, 42, 45, 52, 52, 45, 45, 50, 50, 47, 50, 52, 52]
const TUNE: Record<number, number> = { 64: 76, 67: 73, 70: 71, 72: 73, 75: 69, 80: 69, 83: 71, 86: 73, 88: 74, 91: 73, 93: 71, 96: 73, 99: 69, 102: 66, 104: 69, 107: 71, 112: 71, 115: 73, 118: 74, 120: 76, 123: 74, 125: 71 }

export interface Step { chord: number | null; open: boolean; lead: number | null; kick: boolean; snare: boolean; hat: boolean; crash: boolean }
export function song(step: number): Step {
  const s = step % STEPS, bar = s >> 3, beat = s & 7, loud = bar >= 8, stop = bar === 7 && beat > 4
  return {
    chord: stop ? null : ROOTS[((s >> 2) % 32) >> 1], open: loud ? beat % 4 === 0 || beat === 3 : beat === 0 && bar % 4 === 3, lead: TUNE[s] ?? null,
    kick: !stop && (beat === 0 || beat === 3 || beat === 5 || (loud && beat === 4)), snare: stop || beat === 2 || beat === 6, hat: !stop && (loud || beat % 2 === 0), crash: s === 64 || s === 0 || (loud && bar % 4 === 0 && beat === 0),
  }
}

/** Steps that went by while the page was blocked. */
export const missed = (next: number, now: number, length: number) => next >= now ? 0 : Math.ceil((now - next) / length - 1e-9)

export class Riff {
  private timer = 0; private step = 0; private next = 0; private bus: GainNode | null = null; private amp!: GainNode
  constructor(private sound: Sound) {}

  start() {
    const c = this.sound.context; if (this.timer || !c) return
    const curve = new Float32Array(513); for (let k = 0; k < 513; k++) curve[k] = Math.tanh((k / 256 - 1) * 5)
    const bus = this.bus = c.createGain(), amp = this.amp = c.createGain(), drive = c.createWaveShaper(), low = c.createBiquadFilter(), body = c.createBiquadFilter(), high = c.createBiquadFilter(), out = c.createGain()
    bus.gain.value = 0.55; drive.curve = curve; drive.oversample = '2x'; high.type = 'highpass'; high.frequency.value = 95; body.type = 'peaking'; body.frequency.value = 900; body.gain.value = -4; low.type = 'lowpass'; low.frequency.value = 3400; low.Q.value = 0.9; out.gain.value = 0.17
    amp.connect(drive).connect(high).connect(body).connect(low).connect(out).connect(bus).connect(this.sound.master)
    this.step = 0; this.next = c.currentTime + 0.06; this.timer = window.setInterval(() => { const n = missed(this.next, c.currentTime, EIGHTH); this.step += n; this.next += n * EIGHTH; for (; this.next < c.currentTime + 0.28; this.next += EIGHTH) this.play(song(this.step++), this.next) }, 90)
  }
  stop(fade = 0.7) {
    clearInterval(this.timer); this.timer = -1; const c = this.sound.context, b = this.bus; if (!c || !b) return
    b.gain.setValueAtTime(b.gain.value, c.currentTime); b.gain.linearRampToValueAtTime(0, c.currentTime + fade); window.setTimeout(() => b.disconnect(), fade * 1000 + 200)
  }
  private string(midi: number, t: number, time: number, gain: number, detune: number) {
    const c = this.sound.context!, o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 440 * 2 ** ((midi - 69) / 12); o.detune.value = detune
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.004); g.gain.exponentialRampToValueAtTime(gain * 0.02, t + time); o.connect(g).connect(this.amp); o.start(t); o.stop(t + time + 0.02)
  }
  private play(s: Step, t: number) {
    const q = this.sound, c = q.context!, at = Math.max(0, t - c.currentTime), b = this.bus!
    if (s.chord) { const time = s.open ? EIGHTH * 3 : EIGHTH * 0.8; for (const n of [0, 7, 12]) for (const d of [-7, 8]) this.string(s.chord + n, t, time, s.open ? 0.2 : 0.16, d); q.ping(440 * 2 ** ((s.chord - 81) / 12), EIGHTH * 1.1, 0.34, 'triangle', undefined, b, at) }
    if (s.lead) this.string(s.lead, t, EIGHTH * 3.2, 0.3, 4)
    if (s.kick) q.ping(150, 0.13, 0.75, 'sine', 45, b, at)
    if (s.snare) { q.burst(1900, 0.5, 0.15, 0.55, 'bandpass', b, at); q.ping(210, 0.08, 0.3, 'triangle', 150, b, at) }
    if (s.hat) q.burst(8500, 1, 0.04, 0.16, 'highpass', b, at)
    if (s.crash) q.burst(5200, 0.4, 1.2, 0.22, 'highpass', b, at)
  }
}
