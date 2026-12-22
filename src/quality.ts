/** Steps of drawing quality, best first. `grass`: tufts per side; `trees`: metres with full leaves. */
export const LEVELS = [
  { trees: 90, shadow: 2048, ratio: 1, grass: true, blur: true, ao: true, glow: true, rays: true },
  { trees: 60, shadow: 2048, ratio: 0.85, grass: true, blur: true, ao: true, glow: true, rays: true },
  { trees: 60, shadow: 1024, ratio: 0.8, grass: true, blur: true, ao: false, glow: true, rays: false },
  { trees: 45, shadow: 1024, ratio: 0.7, grass: false, blur: false, ao: false, glow: true, rays: false },
  { trees: 30, shadow: 1024, ratio: 0.55, grass: false, blur: false, ao: false, glow: false, rays: false },
]

/** Watches frame time and picks a quality step that keeps the ride smooth. */
export class Governor {
  level = 0
  private time = 0; private frames = 0; private good = 0; private wait = 10; private sinceUp = Infinity
  /** frame time when the quality was last full, and the one that proved not to depend on quality */
  private full = 0; private cap = 0

  /** dt in seconds; true when the step changed */
  update(dt: number) {
    if (dt > 0.25) return false
    this.time += dt; this.frames++; this.sinceUp += dt
    if (this.time < 2) return false
    const mean = this.time / this.frames; this.good = mean < 0.0175 ? this.good + this.time : 0; this.time = this.frames = 0
    if (this.cap && mean < this.cap * 1.25) return false; this.cap = 0
    if (this.level === 0) this.full = mean
    // Nothing gained on the way down: the display or the browser sets the pace, so draw everything again.
    if (mean > 0.02 && this.level === LEVELS.length - 1 && mean > this.full * 0.88) { this.cap = mean; this.level = 0; this.good = 0; return true }
    if (mean > 0.02 && this.level < LEVELS.length - 1) { if (this.sinceUp < 10) { this.wait *= 2; this.sinceUp = Infinity } this.level++; this.good = 0; return true }
    if (this.good >= this.wait && this.level > 0) { this.level--; this.good = 0; this.sinceUp = 0; return true }
    return false
  }
}
