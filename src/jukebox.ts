/** The songs: the main theme on the first screen and on the pause screen, four songs shuffled quietly under the ride, and radio1 once, when the blue car is new. */
import type { Sound } from './sound'

/** dB that bring each file to about -16 LUFS (measured with ffmpeg ebur128) */
export const TRACKS = { theme: -7.6, radio1: 6.1, song1: -0.6, song2: -7.2, song3: -4.2, song4: -6.5 }
export type Name = keyof typeof TRACKS
/** the songs are Opus at about 20 kbps, to stay under 0.7 MB a file */
export const FILES: Record<Name, string> = { theme: 'theme.m4a', radio1: 'radio1.m4a', song1: 'song1.webm', song2: 'song2.webm', song3: 'song3.webm', song4: 'song4.webm' }
export const SONGS: Name[] = ['song1', 'song2', 'song3', 'song4']
export type Scene = 'landing' | 'pause' | 'ride' | 'radio' | 'quiet' | 'cheer'
/** how loud the music is in each scene; under the ride it stays in the background */
export const LEVEL: Record<Scene, number> = { landing: 0.55, pause: 0.55, ride: 0.3, radio: 0.5, quiet: 0, /** the end: the theme again, louder than anything on the way */ cheer: 0.85 }
/** seconds of quiet between two songs */
const GAP = 2.5

export function track(s: Scene): Name | 'songs' | null { return s === 'landing' || s === 'pause' || s === 'cheer' ? 'theme' : s === 'ride' ? 'songs' : s === 'radio' ? 'radio1' : null }

/** Every song once a round, in a new order each round, never the same one twice in a row. */
export class Shuffle {
  private left: Name[] = []; private last: Name | null = null
  constructor(private names: Name[], private rand = Math.random) {}
  next(): Name {
    if (!this.left.length) {
      const a = [...this.names]; for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(this.rand() * (k + 1)); [a[k], a[j]] = [a[j], a[k]] }
      if (a.length > 1 && a[0] === this.last) { const j = 1 + Math.floor(this.rand() * (a.length - 1)); [a[0], a[j]] = [a[j], a[0]] }
      this.left = a
    }
    return this.last = this.left.shift()!
  }
}

interface Deck { el: HTMLAudioElement; gain: GainNode }

export class Jukebox {
  private base: Exclude<Scene, 'pause'> = 'landing'; private paused = false; private hidden = false; private resting = false
  private sung: Scene | null = null; private decks = new Map<Name, Deck>(); private bus: GainNode | null = null; private current: Name | null = null; private shuffle: Shuffle; private song: Name
  constructor(private sound: Sound, private url: string, rand = Math.random) { this.shuffle = new Shuffle(SONGS, rand); this.song = this.shuffle.next() }

  get scene(): Scene { return this.paused ? 'pause' : this.base }
  /** the track that plays now, or null */
  get now() { return this.current }
  get playing() { const d = this.current && this.decks.get(this.current); return !!d && !d.el.paused }
  set(base: Exclude<Scene, 'pause'>) { this.base = base; this.apply() }
  pause(on: boolean) { this.paused = on; this.apply() }
  hide(on: boolean) { this.hidden = on; this.apply() }
  /** After a click or a key: the browser lets sound start now. */
  wake() { this.apply() }

  private deck(n: Name): Deck {
    let d = this.decks.get(n); if (d) return d
    const c = this.sound.context!, el = new Audio(this.url + FILES[n]), gain = c.createGain()
    el.preload = n === 'theme' ? 'auto' : 'none'; el.loop = n === 'theme'; gain.gain.value = 0; c.createMediaElementSource(el).connect(gain).connect(this.bus!)
    el.addEventListener('ended', () => this.ended(n)); this.decks.set(n, d = { el, gain }); return d
  }
  private apply() {
    const c = this.sound.context; if (!c) return
    if (!this.bus) { this.bus = c.createGain(); this.bus.gain.value = 0; this.bus.connect(this.sound.master) }
    const t = track(this.scene), want = this.hidden || (t === 'songs' && this.resting) ? null : t === 'songs' ? this.song : t
    if (want !== this.current && this.current) { const old = this.decks.get(this.current)!, was = this.current; old.gain.gain.setTargetAtTime(0, c.currentTime, 0.25); window.setTimeout(() => { if (this.current !== was) old.el.pause() }, this.hidden ? 0 : 1000) }
    if (want === 'theme' && this.scene === 'cheer' && this.sung !== 'cheer') this.deck('theme').el.currentTime = 0; this.sung = this.scene   // for the end it begins at its beginning
    this.current = want; this.bus.gain.setTargetAtTime(LEVEL[this.scene], c.currentTime, 0.3)
    if (want) { const d = this.deck(want); d.gain.gain.setTargetAtTime(10 ** (TRACKS[want] / 20), c.currentTime, 0.2); if (d.el.paused) d.el.play().catch(() => { /* not allowed yet: the next click tries again */ }) }
  }
  private ended(n: Name) {
    if (n === 'radio1') { if (this.base === 'radio') this.set('ride'); return }
    if (n !== this.song) return
    this.song = this.shuffle.next(); this.resting = true; this.apply(); window.setTimeout(() => { this.resting = false; this.apply() }, GAP * 1000)
  }
}
