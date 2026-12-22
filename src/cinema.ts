/** What sits over the picture: the pause screen with the controls, and in the last part of the story a choice of two ways, subtitles for the cutscene, and the screen after the bad end. */
import { said } from './hud'
import type { Case } from './games'

const el = (id: string) => document.getElementById(id) as HTMLElement

/** Two or more ways to go on, as buttons; 1, 2, ... pick one too. The game waits meanwhile. */
export class Choice {
  open = false
  private box = el('choice'); private pick: (k: number) => void = () => {}
  constructor() { addEventListener('keydown', e => { if (!this.open) return; const k = Number(e.key) - 1; if (k >= 0 && k < this.box.querySelectorAll('button').length) { e.preventDefault(); this.close(k) } }) }
  show(options: string[], pick: (k: number) => void, title = 'Co teraz?') {
    this.box.querySelector('h2')!.textContent = title; this.pick = pick; this.open = true; this.box.hidden = false
    this.box.querySelector('div')!.replaceChildren(...options.map((t, k) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<kbd>${k + 1}</kbd>`; b.append(t); b.addEventListener('click', () => this.close(k)); return b }))
    this.box.querySelector('button')!.focus({ preventScroll: true })
  }
  private close(k: number) { if (!this.open) return; this.open = false; this.box.hidden = true; (document.activeElement as HTMLElement | null)?.blur(); this.pick(k) }
}

/** Yellow words at the bottom of a letterboxed picture. */
export class Cinema {
  private sub = el('subtitle')
  /** `scene`: one that can be gone through with E and left with Escape. */
  on(yes: boolean, scene = false) { document.body.classList.toggle('cinema', yes); document.body.classList.toggle('scene', yes && scene); if (!yes) this.say(null) }
  /** What a security camera writes over its picture. */
  cam(text: string | null) { const p = el('cam'); p.hidden = !text; p.textContent = text ?? '' }
  /** Through the binoculars: how many clues, how long this one has been looked at. */
  glass(o: { found: number; all: number; hold: number } | null) { const g = el('glass'); g.hidden = !o; if (!o) return; g.querySelector('b')!.textContent = `${o.found}/${o.all}`; g.style.setProperty('--hold', o.hold.toFixed(3)) }
  /** The night: what time it is, what to do, which keys. */
  when(clock: string | null, task = '', hint = '') { const w = el('when'); w.hidden = !clock; if (!clock) return; const [b, p, s] = [w.querySelector('b')!, w.querySelector('p')!, w.querySelector('small')!]; if (b.textContent !== clock) b.textContent = clock; if (p.textContent !== task) p.textContent = task; if (hint || !task) s.textContent = hint }
  hint(text: string) { el('when').querySelector('small')!.textContent = text }
  /** Jurek's print; null takes it away. */
  photo(url: string | null) { const f = el('photo'); f.hidden = !url; if (url) f.querySelector('img')!.src = url }
  shutter() { const s = el('shutter'); s.classList.remove('on'); void s.offsetWidth; s.classList.add('on') }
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

/** The last card: a stamp, the end, and the game goes on. */
export class Finis {
  open = false
  private box = el('finis'); private on: () => void = () => {}
  constructor() { this.box.querySelector('button')!.addEventListener('click', () => this.close()); addEventListener('keydown', e => { if (this.open && ['KeyE', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); this.close() } }) }
  show(on: () => void) { this.on = on; this.open = true; this.box.hidden = false; this.box.querySelector('button')!.focus({ preventScroll: true }) }
  private close() { if (!this.open) return; this.open = false; this.box.hidden = true; this.on() }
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

/** The notebook: pick a paper, put it to a question, verify all three at once. */
export class Notebook {
  open = false
  private box = el('case'); private hand: string | null = null
  show(c: Case, verify: (right: number | null) => string, done: () => void) {
    this.open = true; this.box.hidden = false; this.box.className = ''; this.hand = null; const ol = this.box.querySelector('ol')!, pile = this.box.querySelector('div')!, go = this.box.querySelector('footer button') as HTMLButtonElement, out = this.box.querySelector('output')!; out.textContent = ''
    const draw = () => {
      ol.replaceChildren(...c.questions.map((q, k) => { const li = document.createElement('li'), b = document.createElement('button'), card = c.cards.find(x => x.id === c.slots[k]); b.type = 'button'; b.className = this.hand ? 'on' : ''; b.append(q.text, Object.assign(document.createElement('span'), { textContent: card?.text ?? '', className: card ? 'set' : '' })); b.onclick = () => { const put = this.hand ?? c.slots[k]; if (put) c.put(put, k); this.hand = null; this.box.className = ''; draw() }; li.append(b); return li }))
      pile.replaceChildren(...c.cards.map(x => { const b = document.createElement('button'); b.type = 'button'; b.dataset.card = x.id; b.textContent = x.text; b.className = c.slots.includes(x.id) ? 'used' : ''; if (this.hand === x.id) b.style.outline = '4px solid #ff4fa0'; b.onclick = () => { this.hand = this.hand === x.id ? null : x.id; const free = c.slots.indexOf(null); if (this.hand && !c.slots.includes(x.id) && free >= 0) { c.put(x.id, free); this.hand = null } this.box.className = ''; draw() }; return b })); go.disabled = !c.ready
    }
    go.onclick = () => { const n = c.verify(); if (n === null) return; out.textContent = verify(n); this.box.className = n === c.questions.length ? 'right' : 'pending'; if (n === c.questions.length) { go.disabled = true; window.setTimeout(() => { this.open = false; this.box.hidden = true; (document.activeElement as HTMLElement | null)?.blur(); done() }, 1700) } }
    draw(); (pile.querySelector('button') as HTMLButtonElement).focus({ preventScroll: true })
  }
}
