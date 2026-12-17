/** All sound is made here from oscillators and noise; there are no audio files. */
import type { Bike, Hit } from './bike'
import { clamp, lerp } from './frame'
import { feel } from './juice'
import type { Knock } from './loose'
import { TUNE } from './tune'

/** Idle low, climbs within each gear, lower again after a shift. Higher gears start a little higher. */
export function engineHz(b: Pick<Bike, 'vf' | 'gear' | 'rpm'>) {
  const { low, high } = TUNE.engine, from = b.gear > 1 ? 0.42 + 0.03 * b.gear : 0.04
  return lerp(low, high, clamp(lerp(from, 1, b.rpm), 0, 1))
}

export class Sound {
  private c: AudioContext | null = null
  private out!: GainNode; private noise!: AudioBuffer; private echoIn!: DelayNode
  private engine!: { saw: OscillatorNode; saw2: OscillatorNode; sub: OscillatorNode; tone: BiquadFilterNode; gain: GainNode; grit: GainNode }
  private wind!: GainNode; private windTone!: BiquadFilterNode; private squeal!: GainNode; private rumble!: GainNode; private drone!: GainNode; private hz = 55; private dead = 0
  muted = (() => { try { return localStorage.getItem('tomaszowo.muted') === '1' } catch { return false } })()

  get context() { return this.c }
  get master() { return this.out }

  /** Browsers allow sound only after a click or key press. */
  start() {
    if (this.c) { void this.c.resume(); return }
    if (typeof AudioContext === 'undefined') return
    const c = this.c = new AudioContext(), comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(c.destination)
    this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : 0.8; this.out.connect(comp)
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const n = this.noise.getChannelData(0); for (let k = 0; k < n.length; k++) n[k] = Math.random() * 2 - 1
    this.echoIn = c.createDelay(1); this.echoIn.delayTime.value = 0.45; const back = c.createGain(), dull = c.createBiquadFilter(); back.gain.value = 0.55; dull.type = 'lowpass'; dull.frequency.value = 1800; this.echoIn.connect(dull).connect(back).connect(this.echoIn); dull.connect(this.out)

    const osc = (type: OscillatorType, detune: number) => { const o = c.createOscillator(); o.type = type; o.detune.value = detune; o.start(); return o }
    const saw = osc('sawtooth', -9), saw2 = osc('sawtooth', 11), sub = osc('square', 0), tone = c.createBiquadFilter(), gain = c.createGain(), mix = c.createGain(), drive = c.createWaveShaper(), grit = c.createGain(), curve = new Float32Array(257)
    for (let k = 0; k < 257; k++) curve[k] = Math.tanh((k / 128 - 1) * 2.6); drive.curve = curve; tone.type = 'lowpass'; tone.Q.value = 3; gain.gain.value = 0; mix.gain.value = 0.5; grit.gain.value = 0.1
    for (const o of [saw, saw2, sub]) o.connect(mix); this.loop('bandpass', 420, 0.8).connect(grit); grit.connect(mix); mix.connect(drive).connect(tone).connect(gain).connect(this.out); this.engine = { saw, saw2, sub, tone, gain, grit }
    const layer = (type: BiquadFilterType, f: number, q: number): [GainNode, BiquadFilterNode] => { const s = this.loop(type, f, q), g = c.createGain(); g.gain.value = 0; s.connect(g).connect(this.out); return [g, s] }
    ;[this.wind, this.windTone] = layer('bandpass', 500, 0.5); [this.squeal] = layer('bandpass', 1500, 9); [this.rumble] = layer('lowpass', 130, 1); this.hell(osc)
  }

  /** Low fifth gone wrong: two detuned tones a tritone apart, breathing. */
  private hell(osc: (type: OscillatorType, detune: number) => OscillatorNode) {
    const c = this.c!, f = c.createBiquadFilter(), breath = c.createGain(), slow = osc('sine', 0), depth = c.createGain(); this.drone = c.createGain(); this.drone.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 300; f.Q.value = 5; slow.frequency.value = 0.31; depth.gain.value = 0.35; breath.gain.value = 0.65
    for (const [hz, d] of [[41.2, -8], [41.2, 9], [58.27, 0], [116.5, 14]]) { const o = osc('sawtooth', d); o.frequency.value = hz; o.connect(f) }
    this.loop('bandpass', 2600, 6).connect(breath); slow.connect(depth).connect(breath.gain); f.connect(breath).connect(this.drone).connect(this.out)
  }
  private shade = 0
  /** 0 nothing, 1 right next to him; the engine does not like it either. */
  aura(x: number) { this.shade = x; if (this.c) this.drone.gain.setTargetAtTime(x * 0.42, this.c.currentTime, 0.1) }
  vanish() { this.ping(70, 1.6, 0.8, 'sine', 24); this.burst(500, 0.6, 1.3, 0.5, 'lowpass', this.echoIn); this.burst(3800, 2, 0.5, 0.2) }

  mute(on = !this.muted) { this.muted = on; try { localStorage.setItem('tomaszowo.muted', on ? '1' : '0') } catch { /* private window */ } if (this.c) this.out.gain.setTargetAtTime(on ? 0 : 0.8, this.c.currentTime, 0.03) }
  pause(on: boolean) { if (this.c) void (on ? this.c.suspend() : this.c.resume()) }

  private loop(type: BiquadFilterType, f: number, q: number) { const c = this.c!, s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = this.noise; s.loop = true; s.start(0, Math.random()); b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); return b }

  /** `level`: 0 silent engine (landing screen), 1 riding. */
  update(b: Bike, throttle: number, paved: boolean, dt: number, level = 1) {
    if (!this.c) return
    const t = this.c.currentTime, e = this.engine, v = Math.hypot(b.vf, b.vs), load = throttle > 0 && b.shiftLeft <= 0 && !b.thrown ? 1 : 0, set = (p: AudioParam, x: number, tc = 0.04) => p.setTargetAtTime(x, t, tc)
    this.dead = b.thrown > 0 ? 1 : Math.max(0, this.dead - dt * 2)
    const want = engineHz(b) * (b.airborne && load ? 1.22 : 1) * (1 - 0.6 * this.dead) * (1 - 0.3 * this.shade) + Math.sin(t * 31) * (v < 1 ? 1.6 : 0.4); this.hz += (want - this.hz) * Math.min(1, dt / 0.045)
    for (const o of [e.saw, e.saw2]) set(o.frequency, this.hz, 0.012); set(e.sub.frequency, this.hz / 2, 0.012)
    set(e.tone.frequency, 260 + this.hz * (load ? 9 : 4.2)); set(e.grit.gain, 0.08 + 0.24 * load); set(e.gain.gain, level * (0.055 + 0.075 * load + 0.045 * b.rpm) * (1 - 0.85 * this.dead))
    const k = (v / TUNE.drive.top) ** 2; set(this.wind.gain, level * k * 0.3, 0.1); set(this.windTone.frequency, 380 + 900 * k, 0.1)
    set(this.squeal.gain, level * (!b.airborne && paved && Math.abs(b.vs) > 2.6 ? clamp(Math.abs(b.vs) * 0.05, 0, 0.32) : 0), 0.03); set(this.rumble.gain, level * (!b.airborne && !paved ? clamp(v * 0.05, 0, 0.5) : 0), 0.05)
  }

  /** Short filtered noise. */
  burst(f: number, q: number, time: number, gain: number, type: BiquadFilterType = 'bandpass', into: AudioNode = this.out, at = 0) {
    const c = this.c; if (!c) return
    const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + at; s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0005, t + time); s.connect(b).connect(g).connect(into); s.start(t, Math.random() * 1.5, time + 0.05)
  }
  /** Decaying tone, optionally sliding to another pitch. */
  ping(f: number, time: number, gain: number, type: OscillatorType = 'sine', to = f, into: AudioNode = this.out, at = 0) {
    const c = this.c; if (!c) return
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + time); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0005, t + time); o.connect(g).connect(into); o.start(t); o.stop(t + time + 0.05)
  }
  echo() { return this.echoIn as AudioNode }

  private metal(f: number, gain: number, time = 0.5) { for (const [k, r] of [1, 1.83, 2.71, 4.13].entries()) this.ping(f * r * (0.98 + Math.random() * 0.04), time / (1 + k * 0.5), gain / (1 + k * 0.6), 'sine') }

  hit(h: Hit) {
    if (!this.c) return
    const v = feel(h).volume
    switch (h.kind) {
      case 'shift': this.burst(2400, 2, 0.03, v); this.ping(180, 0.05, v, 'square', 90); break
      case 'land': this.ping(95, 0.22, v, 'sine', 38); this.burst(220, 0.8, 0.16, v * 0.9, 'lowpass'); break
      case 'loose': this.ping(120, 0.12, v * 0.8, 'sine', 50); this.burst(1500, 0.7, 0.12, v * 0.7); this.metal(lerp(900, 260, clamp((h.mass ?? 10) / 45, 0, 1)), v * 0.22, 0.6); break
      case 'person': this.ping(130, 0.16, v, 'sine', 48); this.burst(380, 0.8, 0.14, v, 'lowpass'); this.voice(1); break
      case 'throw': this.burst(300, 0.6, 0.7, v, 'lowpass'); this.metal(170, 0.25, 1.1) // falls through: a crash is also a wall hit
      case 'wall': this.ping(110, 0.25, v, 'sine', 32); this.burst(700, 0.5, 0.28, v); this.burst(3200, 0.8, 0.14, v * 0.4); break
      case 'recover': this.burst(900, 3, 0.07, v); this.ping(70, 0.35, v * 0.7, 'sawtooth', 130); break
    }
  }
  knock(k: Knock) { const v = clamp(k.force / 12, 0.05, 0.6); if (k.kind === 'cone' || k.kind === 'crate') { this.burst(k.kind === 'cone' ? 420 : 650, 1.5, 0.09, v); this.ping(k.kind === 'cone' ? 130 : 210, 0.08, v * 0.6, 'triangle', 80) } else { this.metal({ bin: 310, bench: 240, sign: 720, mirror: 900 }[k.kind], v * 0.2, 0.35); this.burst(1100, 1, 0.06, v * 0.6) } }

  /** `near`: 1 next to the rider, 0 far away */
  smash(near: number) { const v = near * near; this.burst(5200, 0.9, 0.16, v * 0.7, 'highpass'); for (let k = 0; k < 6; k++) this.ping(2300 + Math.random() * 4200, 0.09 + Math.random() * 0.2, v * 0.1, 'sine', undefined, this.out, k * 0.018 * Math.random() * 2) }
  /** Dry iron on iron. */
  creak(v: number) { const f = 620 + Math.random() * 90; this.ping(f, 0.34, v * 0.07, 'sawtooth', f * 1.42, this.out); this.ping(f * 2.02, 0.26, v * 0.04, 'triangle', f * 2.7, this.out, 0.04); this.ping(f * 1.5, 0.16, v * 0.03, 'sawtooth', f * 1.2, this.out, 0.36) }
  swish() { this.burst(900, 1.2, 0.16, 0.22) }
  /** A short twist of the throttle. */
  blip(gain = 0.3) { this.ping(70, 0.34, gain, 'sawtooth', 190); this.ping(35, 0.34, gain, 'square', 95); this.burst(520, 0.8, 0.26, gain * 0.9) }
  bell() { for (let k = 0; k < 3; k++) for (const [r, g, t] of [[0.5, 0.2, 5], [1, 0.3, 4], [1.19, 0.16, 3], [1.5, 0.1, 2.4], [2, 0.16, 2], [2.74, 0.06, 1.2], [4.1, 0.04, 0.6]]) this.ping(294 * r, t, g, 'sine', undefined, this.out, k * 1.5) }
  horn() { for (const t of [0, 0.32]) for (const f of [392, 494]) { this.ping(f, t ? 0.6 : 0.22, 0.16, 'sawtooth', undefined, this.out, t); this.ping(f, t ? 0.6 : 0.22, 0.1, 'square', undefined, this.out, t) } }
  /** An electric bell in an empty corridor. */
  schoolBell() { for (let k = 0; k < 44; k++) { const at = k * 0.045; this.ping(1870, 0.07, 0.11, 'triangle', undefined, this.out, at); this.ping(2790, 0.05, 0.05, 'sine', undefined, k % 4 ? this.out : this.echoIn, at) } }
  /** A fist on sheet metal, and then a dog. */
  garage() {
    for (const t of [0, 0.24, 0.48]) { this.burst(260, 0.7, 0.32, 0.6, 'lowpass', this.out, t); this.burst(1700, 1.4, 0.14, 0.2, 'bandpass', this.out, t); for (const f of [97, 163, 241, 388]) this.ping(f * (0.98 + 0.04 * Math.random()), 0.5, 0.11, 'triangle', undefined, this.out, t) }
    for (const t of [1.1, 1.38, 1.95, 2.2, 2.46]) { this.ping(420, 0.13, 0.2, 'sawtooth', 190, this.out, t); this.burst(900, 1.6, 0.11, 0.34, 'bandpass', this.out, t) }
  }
  /** Cloth, and keys in the pocket. */
  pocket() { this.burst(700, 0.6, 0.3, 0.3); this.burst(1500, 0.8, 0.18, 0.16, 'bandpass', this.out, 0.2); for (let k = 0; k < 7; k++) this.ping(3100 + 2600 * Math.random(), 0.16, 0.07, 'sine', undefined, this.out, 0.5 + k * 0.05 + 0.03 * Math.random()) }
  /** The key goes in and turns, the bolt does not move. */
  lock() { for (const [t, f] of [[0, 2600], [0.1, 2100], [0.55, 1300]]) { this.burst(f, 3, 0.04, 0.5, 'bandpass', this.out, t); this.ping(f * 0.4, 0.06, 0.14, 'triangle', undefined, this.out, t) } for (const t of [1.0, 1.28]) { this.burst(240, 0.7, 0.28, 0.6, 'lowpass', this.out, t); for (const f of [97, 163, 241]) this.ping(f, 0.4, 0.12, 'triangle', undefined, this.out, t) } }
  private spoke = 0
  /** Somebody nearby is not happy. */
  voice(near: number) {
    const c = this.c; if (!c || c.currentTime < this.spoke || near < 0.05) return
    this.spoke = c.currentTime + 0.5; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), f = 130 + Math.random() * 190; o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.5, t + 0.09); o.frequency.linearRampToValueAtTime(f * 0.9, t + 0.32); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.6 * near, t + 0.03); g.gain.linearRampToValueAtTime(0.0001, t + 0.36)
    for (const [a, e] of [[450, 320], [1900, 2200]]) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 7; b.frequency.setValueAtTime(a, t); b.frequency.linearRampToValueAtTime(e, t + 0.3); o.connect(b).connect(g) }
    g.connect(this.out); o.start(t); o.stop(t + 0.4)
  }
  /** A voice out of two formants, sent into the long echo. */
  shout() {
    const c = this.c; if (!c) return
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(190, t); o.frequency.linearRampToValueAtTime(285, t + 0.16); o.frequency.linearRampToValueAtTime(170, t + 0.75); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.9, t + 0.05); g.gain.setValueAtTime(0.9, t + 0.5); g.gain.linearRampToValueAtTime(0.0001, t + 0.8)
    for (const [f0, f1, q] of [[560, 420, 8], [1500, 820, 10], [2600, 2400, 12]]) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.linearRampToValueAtTime(f1, t + 0.5); o.connect(b).connect(g) }
    g.connect(this.out); g.connect(this.echoIn); o.start(t); o.stop(t + 0.85)
  }
}
