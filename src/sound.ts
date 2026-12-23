/** All sound effects are made here from oscillators and noise; the songs are files, played by `jukebox.ts`. */
import type { Bike, Hit } from './bike'
import { clamp, lerp } from './frame'
import { feel } from './juice'
import type { Knock } from './loose'
import { CLAPS } from './rig'
import { TUNE, tune } from './tune'

/** Idle low, climbs within each gear, lower again after a shift. Higher gears start a little higher. */
export function engineHz(b: Pick<Bike, 'vf' | 'gear' | 'rpm'> & { car?: boolean }) {
  const { low, high } = tune(b).engine, from = b.gear > 1 ? 0.42 + 0.03 * b.gear : 0.04
  return lerp(low, high, clamp(lerp(from, 1, b.rpm), 0, 1))
}

export class Sound {
  private c: AudioContext | null = null
  private out!: GainNode; private noise!: AudioBuffer; private echoIn!: DelayNode
  private engine!: { saw: OscillatorNode; saw2: OscillatorNode; sub: OscillatorNode; tone: BiquadFilterNode; gain: GainNode; grit: GainNode }
  private wind!: GainNode; private windTone!: BiquadFilterNode; private squeal!: GainNode; private rumble!: GainNode; private drone!: GainNode; private craft!: GainNode; private hz = 55; private dead = 0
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
    ;[this.wind, this.windTone] = layer('bandpass', 500, 0.5); [this.squeal] = layer('bandpass', 1500, 9); [this.rumble] = layer('lowpass', 130, 1); this.hell(osc); this.saucer(osc)
  }

  /** Low fifth gone wrong: two detuned tones a tritone apart, breathing. */
  private hell(osc: (type: OscillatorType, detune: number) => OscillatorNode) {
    const c = this.c!, f = c.createBiquadFilter(), breath = c.createGain(), slow = osc('sine', 0), depth = c.createGain(); this.drone = c.createGain(); this.drone.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 300; f.Q.value = 5; slow.frequency.value = 0.31; depth.gain.value = 0.35; breath.gain.value = 0.65
    for (const [hz, d] of [[41.2, -8], [41.2, 9], [58.27, 0], [116.5, 14]]) { const o = osc('sawtooth', d); o.frequency.value = hz; o.connect(f) }
    this.loop('bandpass', 2600, 6).connect(breath); slow.connect(depth).connect(breath.gain); f.connect(breath).connect(this.drone).connect(this.out)
  }
  /** Something that still runs: a low beat of two tones, and a thin voice that wanders up and down. */
  private saucer(osc: (type: OscillatorType, detune: number) => OscillatorNode) {
    const c = this.c!, thin = c.createGain(), slow = osc('sine', 0), swing = c.createGain(), voice = osc('sine', 0), throb = c.createGain(), beat = osc('sine', 0), depth = c.createGain(); this.craft = c.createGain(); this.craft.gain.value = 0; thin.gain.value = 0.07; throb.gain.value = 0.5; depth.gain.value = 0.4
    for (const hz of [66, 69.5, 132.4]) { const o = osc('triangle', 0); o.frequency.value = hz; o.connect(throb) }
    beat.frequency.value = 2.3; beat.connect(depth).connect(throb.gain); slow.frequency.value = 0.43; swing.gain.value = 210; slow.connect(swing).connect(voice.frequency); voice.frequency.value = 840; voice.connect(thin); thin.connect(this.craft); throb.connect(this.craft); this.craft.connect(this.out)
  }
  /** 0 nothing, 1 next to a wreck */
  hum(x: number) { if (this.c) this.craft.gain.setTargetAtTime(x * x * 0.34, this.c.currentTime, 0.12) }
  /** Somebody small is gone: a quick chirp upwards. */
  blink() { this.ping(420, 0.16, 0.3, 'sine', 2600, this.echoIn); this.ping(620, 0.12, 0.16, 'triangle', 3400, this.out, 0.06) }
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
    const want = engineHz(b) * (b.airborne && load ? 1.22 : 1) * (this.rush ? 1.16 : 1) * (1 - 0.6 * this.dead) * (1 - 0.3 * this.shade) + Math.sin(t * 31) * (v < 1 ? 1.6 : 0.4); this.hz += (want - this.hz) * Math.min(1, dt / 0.045)
    const open = b.car ? load * clamp((b.rpm - 0.58) / 0.14, 0, 1) : 0   // the second cam of the car
    for (const o of [e.saw, e.saw2]) set(o.frequency, this.hz, 0.012); set(e.sub.frequency, this.hz / 2, 0.012)
    set(e.tone.frequency, b.car ? 240 + this.hz * (load ? 4.6 : 2.6) + 1500 * open : 260 + this.hz * (load ? 9 : 4.2)); set(e.grit.gain, (b.car ? 0.05 : 0.08) + 0.24 * load + 0.3 * open); set(e.gain.gain, level * (0.055 + 0.075 * load + 0.045 * b.rpm + 0.05 * open) * (b.car ? 0.85 : 1) * (1 - 0.85 * this.dead))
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
  /** The shot at the very end: a dry crack, a deep boom in the chest, the yard throwing it back, then the ears ring. Loud on purpose, so it skips the master compressor and gets a limiter of its own. */
  fatal() {
    const c = this.c; if (!c || this.muted) return
    const t = c.currentTime, lim = c.createDynamicsCompressor(), drive = c.createWaveShaper(), curve = new Float32Array(257); for (let k = 0; k < 257; k++) curve[k] = Math.tanh((k / 128 - 1) * 3.5)
    drive.curve = curve; lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.25; drive.connect(lim).connect(c.destination)
    const noise = (type: BiquadFilterType, f: number, q: number, gain: number, time: number, into: AudioNode, at = 0) => {
      const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), t0 = t + at; s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q
      g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.0005, t0 + time); s.connect(b).connect(g).connect(into); s.start(t0, Math.random()); s.stop(t0 + time + 0.05)
    }
    noise('highpass', 2200, 0.7, 1.4, 0.07, drive); noise('lowpass', 1400, 0.6, 1.6, 0.35, drive)   // crack and body
    this.ping(170, 0.7, 1.8, 'sine', 30, drive); this.ping(90, 1.3, 1.2, 'sine', 22, drive); this.ping(55, 0.5, 0.9, 'triangle', 26, drive, 0.01)   // the boom
    noise('lowpass', 700, 0.5, 0.7, 2.6, this.echoIn, 0.05); noise('bandpass', 380, 0.8, 0.5, 1.8, lim, 0.32)   // the yard and the hall throw it back
    const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 3950; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0005, t + 4.5); o.connect(g).connect(lim); o.start(t); o.stop(t + 4.6)   // the ears ring
    window.setTimeout(() => { drive.disconnect(); lim.disconnect() }, 5200)
  }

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
  /** A shot: `near` 1 next to it, 0 far away. */
  bang(near = 1) { const v = near * near; this.burst(1700, 0.5, 0.12, v * 0.95, 'lowpass'); this.burst(4400, 0.7, 0.05, v * 0.6, 'highpass'); this.ping(120, 0.16, v * 0.8, 'sine', 38); this.burst(700, 0.6, 0.6, v * 0.3, 'lowpass', this.echoIn) }
  ricochet(near: number) { const f = 2400 + Math.random() * 1600; this.ping(f, 0.28, near * 0.1, 'sine', f * 0.35) }
  /** A bullet meets somebody: a dull blow, a slap of cloth, a grunt; `out`: the last one, with the weight of a falling man and a can that bursts. */
  thud(near: number, out = false) {
    this.ping(165, 0.10, 0.95 * near, 'sine', 46); this.burst(520, 0.8, 0.07, 0.9 * near, 'lowpass'); this.burst(2100, 1.2, 0.030, 0.55 * near); this.ping(210 + Math.random() * 50, 0.14, 0.16 * near, 'sawtooth', 120, this.out, 0.05)
    if (!out) return; this.ping(74, 0.42, 1.0 * near, 'sine', 30, this.out, 0.02); this.burst(3600, 0.6, 0.45, 0.30 * near, 'highpass', this.out, 0.06); this.ping(1250, 0.22, 0.12 * near, 'triangle', 760, this.out, 0.05); this.burst(240, 0.7, 0.22, 0.8 * near, 'lowpass', this.out, 0.42); this.ping(98, 0.2, 0.7 * near, 'sine', 40, this.out, 0.42)
  }
  /** a bullet going past the ear */
  whiz() { this.burst(3200, 2.5, 0.09, 0.35) }
  empty() { this.burst(5200, 5, 0.025, 0.35) }
  reload(near = 1) { for (const t of [0, 0.5, 1.2]) this.burst(3600 - t * 900, 4, 0.03, 0.3 * near, 'bandpass', this.out, t) }
  /** hit: a thump in the chest */
  ouch() { this.ping(80, 0.3, 0.9, 'sine', 40); this.burst(300, 0.8, 0.2, 0.6, 'lowpass') }
  /** One more link in the chain: each a step higher on the scale. */
  trick(n: number) { const f = 392 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(10, n)] / 12); this.ping(f, 0.20, 0.16, 'triangle'); this.ping(f * 2, 0.12, 0.07, 'sine'); this.burst(5200, 1.2, 0.03, 0.10, 'highpass') }
  /** The chain is paid: coins, and a glug into the can. */
  paid(k: number) { const n = 3 + Math.round(k * 5); for (let i = 0; i < n; i++) { const f = 523 * 2 ** ([0, 4, 7, 12, 16, 19, 24, 28][i] / 12); this.ping(f, 0.32, 0.13, 'triangle', undefined, this.out, i * 0.055); this.ping(f * 2.01, 0.18, 0.05, 'sine', undefined, this.out, i * 0.055) } for (let i = 0; i < 4; i++) this.ping(190 + i * 46, 0.09, 0.22, 'sine', 330 + i * 60, this.out, 0.10 + i * 0.085) }
  lostChain() { for (const [t, f] of [[0, 311], [0.13, 277], [0.26, 208]]) { this.ping(f, 0.3, 0.13, 'sawtooth', f * 0.92, this.out, t); this.ping(f / 2, 0.3, 0.12, 'square', f * 0.46, this.out, t) } }
  /** Something went past the ear, `side` -1 left, 1 right. */
  whoosh(k: number, side: number) {
    const c = this.c; if (!c) return; const t = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = this.noise; b.type = 'bandpass'; b.Q.value = 1.1; b.frequency.setValueAtTime(500, t); b.frequency.exponentialRampToValueAtTime(2600, t + 0.07); b.frequency.exponentialRampToValueAtTime(300, t + 0.26)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25 + 0.75 * k, t + 0.07); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.3); p.pan.setValueAtTime(side * 0.35, t); p.pan.linearRampToValueAtTime(side, t + 0.12); s.connect(b).connect(g).connect(p).connect(this.out); s.start(t, Math.random()); s.stop(t + 0.32)
  }
  /** somebody comes out of a river */ water() { for (const [t, f, g] of [[0, 700, 0.5], [0.5, 520, 0.35], [1.1, 900, 0.4], [1.8, 620, 0.35], [2.6, 480, 0.3]]) { this.burst(f, 1.2, 0.5, g, 'bandpass', this.out, t); this.burst(2600, 0.8, 0.22, g * 0.3, 'bandpass', this.echoIn, t + 0.05) } this.ping(46, 3.4, 0.35, 'sine', 38, this.out) }
  /** the door of a car, from inside */ door() { this.burst(170, 0.8, 0.22, 1, 'lowpass'); this.ping(64, 0.28, 0.9, 'sine', 40); this.burst(1500, 2, 0.05, 0.4); this.burst(2300, 3, 0.03, 0.35, 'bandpass', this.out, 0.05) }
  /** A crown cap, fizz, and then the kick. */
  gulp() { this.ping(900, 0.05, 0.3, 'square', 260); this.burst(6500, 0.6, 0.5, 0.22, 'highpass', this.out, 0.03); this.ping(60, 0.7, 0.7, 'sawtooth', 210, this.out, 0.05); this.burst(420, 0.7, 0.5, 0.7, 'lowpass', this.out, 0.05) }
  private jet: GainNode | null = null
  /** The roar while the can lasts. */
  roar(on: boolean) { const c = this.c; if (!c) return; if (!this.jet) { if (!on) return; this.jet = c.createGain(); this.jet.gain.value = 0; this.loop('bandpass', 240, 0.7).connect(this.jet); const h = c.createGain(); h.gain.value = 0.35; this.loop('highpass', 3200, 0.5).connect(h).connect(this.jet); this.jet.connect(this.out) } this.jet.gain.setTargetAtTime(on ? 0.42 : 0, c.currentTime, on ? 0.04 : 0.16) }
  wobble() { this.burst(1700, 5, 0.22, 0.4); this.ping(140, 0.2, 0.5, 'sine', 70) }
  key() { this.burst(3400, 3, 0.03, 0.3); this.ping(210, 0.03, 0.12, 'square', 160) }
  click() { this.burst(2600, 3, 0.03, 0.4); this.ping(320, 0.05, 0.2, 'triangle', 220) }
  tick(k: number) { this.ping(900 + 90 * k, 0.04, 0.10, 'sine') }
  shutter() { this.burst(4200, 2, 0.04, 0.6); this.burst(1500, 2, 0.06, 0.5, 'bandpass', this.out, 0.07); this.ping(1900, 0.5, 0.05, 'sine', 2600, this.out, 0.12) }
  /** A rubber stamp comes down on a wooden table. */
  stamp() { this.ping(110, 0.22, 1, 'sine', 46); this.burst(420, 0.8, 0.14, 0.9, 'lowpass'); this.burst(2300, 1.4, 0.04, 0.35) }
  /** A bottle lands among the others; with every one in a row a little higher. */
  clink(n: number) { const f = 1650 * 2 ** (Math.min(n, 9) * 1.5 / 12); this.ping(f, 0.24, 0.20, 'sine'); this.ping(f * 1.506, 0.16, 0.12, 'sine', undefined, this.out, 0.02); this.ping(f * 2.76, 0.09, 0.07, 'sine', undefined, this.out, 0.012); this.ping(170, 0.09, 0.42, 'sine', 96); this.burst(900, 0.9, 0.05, 0.4) }
  private diesel: { saw: OscillatorNode; knock: OscillatorNode; gain: GainNode; tone: BiquadFilterNode } | null = null
  /** The truck: `near` 0 to 1, `v` how fast it goes. */
  lorry(near: number, v: number) {
    const c = this.c; if (!c) return; if (!this.diesel) { if (near <= 0) return; const saw = c.createOscillator(), knock = c.createOscillator(), beat = c.createGain(), tone = c.createBiquadFilter(), gain = c.createGain(); saw.type = 'sawtooth'; knock.type = 'square'; beat.gain.value = 0.5; tone.type = 'lowpass'; tone.frequency.value = 420; gain.gain.value = 0; knock.connect(beat).connect(gain.gain); saw.connect(tone).connect(gain).connect(this.out); saw.start(); knock.start(); this.diesel = { saw, knock, gain, tone }; this.dieselBeat = beat }
    const d = this.diesel, f = 38 + v * 2.6; d.saw.frequency.setTargetAtTime(f, c.currentTime, 0.2); d.knock.frequency.setTargetAtTime(f / 3.2, c.currentTime, 0.2); d.tone.frequency.setTargetAtTime(300 + v * 26, c.currentTime, 0.2); d.gain.gain.setTargetAtTime(near * 0.10, c.currentTime, 0.15); this.dieselBeat!.gain.setTargetAtTime(near * 0.06, c.currentTime, 0.15)
  }
  private dieselBeat: GainNode | null = null
  /** The rocket: `near` 0 to 1, `d` metres away, so that far off only the lowest part is left. */
  rocket(near: number, d: number) {
    const c = this.c; if (!c) return; if (!this.blast) { if (near <= 0) return; const s = c.createBufferSource(), low = c.createBiquadFilter(), gain = c.createGain(), crack = c.createBiquadFilter(), top = c.createGain(), flutter = c.createOscillator(), beat = c.createGain(); s.buffer = this.noise; s.loop = true; low.type = 'lowpass'; crack.type = 'bandpass'; crack.frequency.value = 900; crack.Q.value = 0.5; flutter.type = 'sawtooth'; flutter.frequency.value = 23; beat.gain.value = 0; gain.gain.value = 0; top.gain.value = 0; s.connect(low).connect(gain).connect(this.out); s.connect(crack).connect(top).connect(this.out); flutter.connect(beat).connect(gain.gain); s.start(); flutter.start(); this.blast = { low, gain, top, beat } }
    const b = this.blast, t = c.currentTime, k = near * near; b.low.frequency.setTargetAtTime(70 + 420 * Math.exp(-d / 260), t, 0.2); b.gain.gain.setTargetAtTime(1.5 * k, t, 0.18); b.beat.gain.setTargetAtTime(0.35 * k, t, 0.18); b.top.gain.setTargetAtTime(0.5 * k * Math.exp(-d / 160), t, 0.18)
  }
  private blast: { low: BiquadFilterNode; gain: GainNode; top: GainNode; beat: GainNode } | null = null
  /** Concrete on concrete, and something heavy under it. */
  grind() { for (let k = 0; k < 16; k++) { const t = k * 0.2 + Math.random() * 0.1; this.burst(180 + Math.random() * 160, 1.2, 0.3, 0.55, 'bandpass', this.out, t); this.burst(900 + Math.random() * 900, 2.5, 0.12, 0.10, 'bandpass', this.echoIn, t) } this.ping(41, 3.6, 0.7, 'sawtooth', 33, this.out); this.ping(27, 4.2, 0.8, 'sine', 24, this.out) }
  /** Something comes down from very high. */
  whistle(secs: number, near: number) { this.ping(2300, secs, 0.16 * near, 'sine', 520); this.ping(2330, secs, 0.08 * near, 'triangle', 540, this.echoIn, 0.02) }
  tin() { this.metal(1150, 0.34, 0.7); this.burst(3400, 1, 0.05, 0.5); this.ping(2300, 0.35, 0.10, 'sine', 2250, this.out, 0.02) }
  static() { this.burst(3000, 0.4, 0.5, 0.4); this.burst(6200, 0.6, 0.9, 0.16, 'highpass'); this.ping(50, 0.8, 0.2, 'square') }
  /** Last night: ears that ring, a heart, somebody shouting on the other side of a wall. */
  memory() { this.ping(3300, 2.6, 0.05, 'sine'); for (const t of [0, 0.7, 1.4, 2.1]) { this.ping(58, 0.2, 0.9, 'sine', 40, this.out, t); this.ping(52, 0.18, 0.6, 'sine', 38, this.out, t + 0.2) } this.burst(300, 0.6, 2.4, 0.3, 'lowpass', this.echoIn); for (const [t, f] of [[0.5, 170], [0.75, 210], [1.15, 150]]) { this.ping(f, 0.24, 0.16, 'sawtooth', f * 0.8, this.echoIn, t) } }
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
  /** A boot, a bolt that gives way, two doors against two walls. */
  kick() { this.ping(120, 0.3, 1, 'sine', 30); this.burst(240, 0.7, 0.4, 1, 'lowpass'); this.burst(2600, 0.8, 0.09, 0.5); this.metal(140, 0.3, 1.2); for (const t of [0.17, 0.21, 0.4]) { this.burst(380, 0.8, 0.3, 0.5, 'lowpass', this.out, t); for (const f of [88, 151, 233, 402]) this.ping(f, 0.6, 0.1, 'triangle', undefined, this.out, t) } for (let k = 0; k < 4; k++) this.ping(2400 + 1500 * Math.random(), 0.1, 0.07, 'sine', undefined, this.out, 0.5 + k * 0.09) }
  paper() { for (const [t, f, g] of [[0, 4200, 0.2], [0.09, 5600, 0.14], [0.2, 3600, 0.2], [0.34, 5000, 0.1]]) this.burst(f, 0.7, 0.11, g, 'bandpass', this.out, t) }
  buzz() { for (const t of [0, 0.5]) { this.ping(98, t ? 0.7 : 0.38, 0.3, 'square', undefined, this.out, t); this.ping(147, t ? 0.7 : 0.38, 0.16, 'sawtooth', undefined, this.out, t) } }
  /** Electric motor and a chain that wants oil. */
  motor(time: number) { this.ping(62, time, 0.2, 'sawtooth', 74); this.burst(300, 1, time, 0.3); for (let t = 0.1; t < time; t += 0.13) { this.burst(1900, 3, 0.04, 0.16, 'bandpass', this.out, t); this.ping(540 + 60 * Math.random(), 0.05, 0.05, 'square', undefined, this.out, t) } }
  clank() { this.burst(300, 0.7, 0.3, 0.7, 'lowpass'); this.metal(150, 0.3, 1) }
  siren(near: number, time: number) { if (near < 0.05) return; for (let t = 0; t < time; t += 0.62) { this.ping(520, 0.31, 0.2 * near, 'square', 760, this.out, t); this.ping(760, 0.31, 0.2 * near, 'square', 520, this.out, t + 0.31) } }
  /** Into the car or back on the bike: a door and a starter, or a kick. */
  swap(car: boolean) { if (car) { this.burst(260, 0.8, 0.16, 0.8, 'lowpass'); this.ping(86, 0.16, 0.6, 'sine', 46); this.ping(90, 0.5, 0.3, 'sawtooth', 260, this.out, 0.12); this.burst(2100, 0.9, 0.22, 0.26, 'bandpass', this.out, 0.5) } else { this.burst(900, 2, 0.07, 0.5); this.blip(0.36) } }
  /** Flames from the exhaust. */
  pop() { for (const t of [0, 0.07, 0.11]) { this.burst(700, 0.6, 0.07, 0.8, 'lowpass', this.out, t); this.ping(150, 0.07, 0.4, 'square', 60, this.out, t) } this.burst(5200, 0.8, 0.2, 0.12, 'highpass') }
  /** A man in a tin horn: click, a few angry syllables, click. */
  radio(near: number, length = 20) {
    const c = this.c; if (!c || near < 0.04) return
    const n = clamp(Math.round(length / 6), 2, 8), t0 = c.currentTime + 0.05, f = c.createBiquadFilter(), g = c.createGain(), crush = c.createWaveShaper(), curve = new Float32Array(65); for (let k = 0; k < 65; k++) curve[k] = Math.tanh((k / 32 - 1) * 6); crush.curve = curve; f.type = 'bandpass'; f.frequency.value = 1350; f.Q.value = 1.4; g.gain.value = 0.2 * near; crush.connect(f).connect(g); g.connect(this.out); g.connect(this.echoIn)
    for (const t of [0, n * 0.15 + 0.1]) this.burst(2500, 1.5, 0.04, 0.4 * near, 'bandpass', this.out, t)
    for (let k = 0; k < n; k++) { const o = c.createOscillator(), e = c.createGain(), t = t0 + k * 0.15, p = 105 + 40 * Math.random(); o.type = 'sawtooth'; o.frequency.setValueAtTime(p, t); o.frequency.linearRampToValueAtTime(p * (0.85 + 0.4 * Math.random()), t + 0.12); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(0.7, t + 0.02); e.gain.linearRampToValueAtTime(0.0001, t + 0.13); for (const [a, q] of [[380 + 420 * Math.random(), 6], [1100 + 900 * Math.random(), 8]]) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = a; b.Q.value = q; o.connect(b).connect(e) } e.connect(crush); o.start(t); o.stop(t + 0.15) }
  }
  private spoke = 0
  /** set while the boost works */
  rush = false
  // --- the night of Kamil
  foot(hard: boolean) { this.burst(hard ? 1100 : 480, 0.8, 0.05, hard ? 0.10 : 0.13, 'bandpass'); this.burst(150, 0.7, 0.06, 0.16, 'lowpass') }
  /** The bulb, and the whine while it gathers light again. */
  bulb(near: number) { this.burst(3200, 0.7, 0.07, 0.6 * near, 'highpass'); this.ping(150, 0.09, 0.4 * near, 'sine', 60); this.ping(3600, 1.5, 0.018 * near, 'sine', 8600, this.out, 0.15) }
  thunder() { const d = 0.3 + Math.random() * 0.9; this.burst(2100, 0.5, 0.12, 0.35, 'bandpass', this.echoIn, d); for (const [t, f, g] of [[0, 130, 1], [0.35, 85, 0.9], [0.9, 65, 0.7], [1.6, 55, 0.45]]) this.burst(f, 0.6, 1.5, g, 'lowpass', this.echoIn, d + t); this.ping(44, 2.4, 0.5, 'sine', 26, this.out, d) }
  bark() { const f = 300 + Math.random() * 260; for (const t of Math.random() < 0.5 ? [0] : [0, 0.17]) { this.ping(f, 0.10, 0.22, 'sawtooth', f * 0.48, this.out, t); this.burst(f * 3.2, 1.3, 0.09, 0.42, 'bandpass', this.out, t); this.burst(f * 2, 1, 0.2, 0.1, 'bandpass', this.echoIn, t) } }
  cluck() { for (const [t, f] of [[0, 520], [0.14, 560], [0.27, 500], [0.40, 840]]) { this.ping(f, t > 0.3 ? 0.16 : 0.05, 0.10, 'triangle', f * 1.25, this.out, t); this.burst(f * 2.4, 3, 0.04, 0.08, 'bandpass', this.out, t) } }
  /** Many voices that have been dead for a long time. */
  ghost() { for (const f of [146, 173, 219]) this.ping(f, 1.6, 0.10, 'triangle', f * 0.84, this.echoIn, Math.random() * 0.2); for (const t of [0, 0.35, 0.8]) this.burst(1500 + Math.random() * 900, 4, 0.5, 0.22, 'bandpass', this.echoIn, t) }
  /** A television, from the height of a man. */
  crash() { this.burst(170, 0.7, 0.4, 0.9, 'lowpass', this.echoIn); this.burst(3400, 0.7, 0.5, 0.45, 'highpass', this.echoIn, 0.03); for (let k = 0; k < 9; k++) this.ping(2100 + Math.random() * 3200, 0.22, 0.05, 'sine', undefined, this.echoIn, 0.04 + Math.random() * 0.5) }
  /** Fists on a steel door. */
  pound() { for (const t of [0, 0.19, 0.38, 0.62, 0.78]) { this.burst(190, 0.8, 0.2, 0.9, 'lowpass', this.out, t); for (const f of [94, 157, 238, 391]) this.ping(f * (0.97 + 0.06 * Math.random()), 0.45, 0.11, 'triangle', undefined, this.out, t) } }
  punch() { this.ping(150, 0.12, 0.8, 'sine', 50); this.burst(700, 0.8, 0.07, 0.6) }
  fall() { this.burst(200, 0.7, 0.35, 0.8, 'lowpass'); this.ping(78, 0.25, 0.7, 'sine', 40); this.burst(900, 0.7, 0.3, 0.2, 'bandpass', this.out, 0.06) }
  lampOn() { this.ping(1960, 0.5, 0.05, 'sine'); this.ping(100, 0.6, 0.10, 'sawtooth') }
  private pour: GainNode | null = null
  rain(level: number) { const c = this.c; if (!c) return; if (!this.pour) { this.pour = c.createGain(); this.pour.gain.value = 0; this.loop('highpass', 1700, 0.3).connect(this.pour); this.loop('lowpass', 420, 0.4).connect(this.pour); this.pour.connect(this.out) } this.pour.gain.setTargetAtTime(level * 0.16, c.currentTime, 0.4) }
  /** Words behind a wall of years: somebody says something, and nobody can hear what. */
  sneeze() { this.ping(240, 0.22, 0.20, 'sawtooth', 520); this.burst(900, 1.5, 0.20, 0.25, 'bandpass'); this.burst(3600, 0.7, 0.22, 0.9, 'highpass', this.out, 0.24); this.ping(420, 0.14, 0.32, 'sawtooth', 150, this.out, 0.24); this.burst(1500, 0.8, 0.3, 0.5, 'bandpass', this.echoIn, 0.26) }
  /** a sack bursts */ puff(near: number) { this.burst(320, 0.6, 0.45, 0.9 * near, 'lowpass'); this.burst(2600, 0.5, 0.7, 0.35 * near, 'bandpass', this.out, 0.03); this.ping(90, 0.16, 0.6 * near, 'sine', 44) }
  /** the flame under a balloon */ burner(near: number) { this.burst(420, 0.5, 1.4, 0.75 * near, 'lowpass'); this.burst(1500, 0.5, 1.3, 0.30 * near, 'bandpass', this.out, 0.04) }
  /** a lift that has seen better days */ lift() { this.burst(900, 2, 0.12, 0.5); this.ping(58, 1.5, 0.35, 'sawtooth', 66, this.out, 0.12); this.ping(116, 1.5, 0.12, 'square', 132, this.out, 0.12); for (let k = 0; k < 4; k++) this.burst(420, 2, 0.05, 0.35, 'bandpass', this.out, 0.3 + k * 0.33); this.ping(1318, 0.7, 0.18, 'sine', undefined, this.out, 1.62) }
  /** out of a loudspeaker, side B */ scream() { const f = 620 + Math.random() * 260; this.ping(f, 1.3, 0.16, 'sawtooth', f * 1.9, this.echoIn); this.ping(f * 1.02, 1.5, 0.12, 'square', f * 0.6, this.echoIn, 0.35); this.burst(1900, 2.2, 1.4, 0.3, 'bandpass', this.echoIn, 0.05) }
  /** something stands there in the dark */ ping2() { this.ping(61, 0.9, 0.7, 'sine', 40); this.ping(92, 0.7, 0.3, 'triangle', 58, this.echoIn, 0.04); this.burst(700, 1.5, 0.5, 0.18, 'bandpass', this.echoIn) }
  rattle() { for (let k = 0; k < 9; k++) { const t = k * 0.11 + Math.random() * 0.05, f = 900 + Math.random() * 1500; this.ping(f, 0.12, 0.09, 'triangle', f * 0.8, this.echoIn, t); this.burst(f * 2, 3, 0.05, 0.3, 'bandpass', this.out, t) } }
  /** a plug comes out, and something slows down */ unplug() { this.burst(2600, 3, 0.04, 0.5); this.ping(190, 1.1, 0.3, 'sawtooth', 34, this.out, 0.05); this.burst(500, 0.8, 0.8, 0.3, 'lowpass', this.out, 0.05) }
  /** one pair of hands among many */ clap(k: number) { const f = 900 + 1500 * Math.random(); this.burst(f, 1.1, 0.05 + 0.03 * Math.random(), 0.20 * k, 'bandpass', this.out, Math.random() * 0.03); if (Math.random() < 0.3) this.burst(f, 0.8, 0.2, 0.05 * k, 'bandpass', this.echoIn) }
  /** three slow claps */ claps() { for (const t of CLAPS) { this.burst(1300, 0.8, 0.1, 0.6, 'bandpass', undefined, t); this.burst(1300, 0.8, 0.3, 0.25, 'bandpass', this.echoIn, t) } }
  /** somebody stands in the door */ three() { for (const [t, f] of [[0, 55], [0.42, 55], [0.84, 82]]) { this.ping(f, 0.6, 0.8, 'sine', f * 0.8, this.out, t); this.burst(180, 0.7, 0.3, 0.6, 'lowpass', this.echoIn, t) } }
  mumble() {
    const c = this.c; if (!c) return; const f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.value = 330; f.Q.value = 0.8; g.gain.value = 1.1; f.connect(g); g.connect(this.out); g.connect(this.echoIn)
    for (const [t0, l, p] of [[0.05, 0.14, 128], [0.22, 0.10, 118], [0.36, 0.26, 141], [0.72, 0.12, 122], [0.88, 0.34, 98]]) { const t = c.currentTime + t0, o = c.createOscillator(), e = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(p, t); o.frequency.linearRampToValueAtTime(p * 0.86, t + l); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(0.5, t + 0.03); e.gain.linearRampToValueAtTime(0.0001, t + l); o.connect(e).connect(f); o.start(t); o.stop(t + l + 0.02) }
  }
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
