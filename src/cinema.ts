/** What sits over the picture: the pause screen with the controls, and in the last part of the story a choice of two ways, subtitles for the cutscene, and the screen after the bad end. */
import { said } from './hud'

const el = (id: string) => document.getElementById(id) as HTMLElement

/** Two or more ways to go on, as buttons; 1, 2, ... pick one too. The game waits meanwhile. */
export class Choice {
  open = false
  private box = el('choice'); private pick: (k: number) => void = () => {}
  constructor() { addEventListener('keydown', e => { if (!this.open) return; const k = Number(e.key) - 1; if (k >= 0 && k < this.box.querySelectorAll('button').length) { e.preventDefault(); this.close(k) } }) }
  show(options: string[], pick: (k: number) => void) {
    this.pick = pick; this.open = true; this.box.hidden = false
    this.box.querySelector('div')!.replaceChildren(...options.map((t, k) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<kbd>${k + 1}</kbd>`; b.append(t); b.addEventListener('click', () => this.close(k)); return b }))
    this.box.querySelector('button')!.focus({ preventScroll: true })
  }
  private close(k: number) { if (!this.open) return; this.open = false; this.box.hidden = true; (document.activeElement as HTMLElement | null)?.blur(); this.pick(k) }
}

/** Yellow words at the bottom of a letterboxed picture. */
export class Cinema {
  private sub = el('subtitle')
  on(yes: boolean) { document.body.classList.toggle('cinema', yes); if (!yes) this.say(null) }
  say(text: string | null, name?: string) { this.sub.hidden = !text; said(this.sub, text ?? '', text ? name : undefined) }
}

/** Black, the end, and a way back to the choice. */
export class GameOver {
  open = false
  private box = el('over'); private again: () => void = () => {}
  constructor() { this.box.querySelector('button')!.addEventListener('click', () => this.close()); addEventListener('keydown', e => { if (this.open && ['KeyE', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); this.close() } }) }
  show(again: () => void) { this.again = again; this.open = true; this.box.hidden = false; this.box.querySelector('button')!.focus({ preventScroll: true }) }
  private close() { if (!this.open) return; this.open = false; this.box.hidden = true; this.again() }
}

/** Escape: the game stops and shows the controls; Escape or the button goes back. */
export class Pause {
  open = false
  onChange: (open: boolean) => void = () => {}
  private box = el('pause')
  constructor() { this.box.querySelector('button')!.addEventListener('click', () => this.show(false)) }
  show(on: boolean) {
    if (on === this.open) return; this.open = on; this.box.hidden = !on
    if (on) { this.box.querySelector('div')!.append(el('keys')); this.box.querySelector('button')!.focus({ preventScroll: true }) }   // the list from the first screen, which is gone by now
    this.onChange(on)
  }
}
