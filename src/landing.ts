/** The first screen: title, paint, Ride, and whatever goes wrong before the ride. */
import { LoadError } from './load'

const KEY = 'tomaszowo.colour', el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

export class Landing {
  colour: string
  onColour: (c: string) => void = () => {}
  onRide: () => void = () => {}
  onAgain: () => void = () => {}
  private form = el<HTMLFormElement>('landing'); private go = el<HTMLButtonElement>('go'); private wrong = el('wrong'); private radios = [...this.form.querySelectorAll<HTMLInputElement>('input[name=paint]')]

  constructor() {
    let kept: string | null = null; try { kept = localStorage.getItem(KEY) } catch { /* private window */ }
    const first = this.radios.find(r => r.value === kept) ?? this.radios.find(r => r.defaultChecked)!; first.checked = true; this.colour = first.value; this.tint()
    this.form.addEventListener('change', e => {
      const r = e.target as HTMLInputElement; if (r.name !== 'paint') return
      this.colour = r.value; this.tint(); this.onColour(r.value); try { localStorage.setItem(KEY, r.value) } catch { /* private window */ }
    })
    this.form.addEventListener('submit', e => { e.preventDefault(); if (!this.go.disabled) this.onRide() })
  }
  /** Offers to forget the story so far. */
  again(offer: boolean) { const b = el<HTMLButtonElement>('again'); b.hidden = !offer; b.onclick = () => { b.hidden = true; this.onAgain(); this.go.focus({ preventScroll: true }) } }
  private tint() { this.form.style.setProperty('--paint', this.colour) }
  private label(text: string) { this.go.querySelector('span')!.textContent = text }

  /** Shows a message; with `retry`, waits until its button is pressed. */
  private tell(text: string, retry?: string) {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: retry }); this.wrong.replaceChildren(text, ...(retry ? [b] : [])); this.wrong.hidden = false; this.go.hidden = true
    return new Promise<void>(done => b.addEventListener('click', () => { this.wrong.hidden = true; this.go.hidden = false; done() }))
  }
  fail(text: string) { void this.tell(text) }

  async load<T>(get: (onProgress: (f: number) => void) => Promise<T>): Promise<T> {
    if (matchMedia('(hover: none) and (pointer: coarse)').matches) await this.tell('Do tej gry trzeba mieć klawiaturę. Otwórz ją na komputerze.', 'Mam klawiaturę')
    for (;;) {
      let live = true; const show = (f: number) => { if (live) { this.go.style.setProperty('--done', String(f)); this.label(`Ładowanie ${Math.floor(f * 100)}%`) } }; show(0)
      try { return await get(show) } catch (e) { live = false; if (!(e instanceof LoadError)) throw e; await this.tell(`${e.message}.`, 'Jeszcze raz') }
    }
  }
  credits(lines: string[]) { el('credits').replaceChildren(lines.join(' · ') + ' · ', Object.assign(document.createElement('a'), { href: 'licenses.txt', textContent: 'Licencje' })) }
  sound(on: boolean) { el('sound').textContent = on ? 'dźwięk' : 'dźwięk wyłączony' }
  ready() { this.label('Jedź'); this.go.disabled = false; this.form.classList.add('ready'); if (document.activeElement === document.body) this.go.focus({ preventScroll: true }) }
  hide() { (document.activeElement as HTMLElement | null)?.blur(); this.form.classList.add('gone'); this.form.inert = true; window.setTimeout(() => { this.form.hidden = true }, 250) }
}
