import type { Controls } from './bike'

const GAME_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'])

export class Input {
  private held = new Set<string>()
  private fresh = new Set<string>()
  private off: () => void

  constructor(target: Window) {
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (!e.repeat && !this.held.has(e.code)) this.fresh.add(e.code)
      this.held.add(e.code)
      // Space on a focused button must still press that button.
      if (GAME_KEYS.has(e.code) && !(e.target as HTMLElement)?.closest?.('button, input, label')) e.preventDefault()
    }
    const up = (e: KeyboardEvent) => { this.held.delete(e.code) }
    const clear = () => { this.held.clear(); this.fresh.clear() }
    target.addEventListener('keydown', down); target.addEventListener('keyup', up); target.addEventListener('blur', clear)
    this.off = () => { target.removeEventListener('keydown', down); target.removeEventListener('keyup', up); target.removeEventListener('blur', clear) }
  }

  private any(...codes: string[]) { return codes.some(c => this.held.has(c)) ? 1 : 0 }

  controls(): Controls {
    return {
      throttle: this.any('KeyW', 'ArrowUp') - this.any('KeyS', 'ArrowDown'),
      steer: this.any('KeyA', 'ArrowLeft') - this.any('KeyD', 'ArrowRight'),
      slide: this.held.has('Space'),
      boost: this.held.has('ShiftLeft') || this.held.has('ShiftRight'),
    }
  }

  /** True as long as the key is down. */
  down(code: string) { return this.held.has(code) }
  /** True once per key press. */
  pressed(code: string) { return this.fresh.delete(code) }
  /** Forget presses nobody asked about. */
  forget() { this.fresh.clear() }
  dispose() { this.off() }
}
