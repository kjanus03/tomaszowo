/** Text over the picture: prompt, subtitle and the black screen. */
const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
/** "NAME: words", the name in bold */
export const said = (p: HTMLElement, text: string, name?: string) => p.replaceChildren(...(name ? [Object.assign(document.createElement('b'), { className: 'who', textContent: name + ':' }), ' '] : []), text)

export class Hud {
  private shown: string | null = null; private timer = 0
  show() { el('hud').hidden = false }
  private arms = ''
  /** The gun in the corner: lives and rounds; null hides it. */
  gun(o: { hearts: number; ammo: number; mag: number; loading: boolean } | null) {
    const key = o ? `${o.hearts}/${o.ammo}/${o.loading}` : ''; if (key === this.arms) return
    const h = el('hearts'), was = this.arms.split('/')[0]; this.arms = key; el('gun').hidden = !o; if (!o) return
    h.textContent = '♥'.repeat(o.hearts) + '♡'.repeat(3 - o.hearts); if (was && Number(was) > o.hearts) { h.classList.remove('hit'); void h.offsetWidth; h.classList.add('hit') }
    const r = el('rounds'); r.classList.toggle('loading', o.loading); r.replaceChildren(...Array.from({ length: o.mag }, (_, k) => Object.assign(document.createElement('i'), { className: k < o.ammo ? '' : 'spent' })))
  }
  prompt(text: string | null) {
    if (text === this.shown) return
    this.shown = text; const p = el('prompt'); p.classList.toggle('on', !!text); if (!text) return
    const [a, b] = text.split(/Press E /); p.replaceChildren(...(b === undefined ? [a] : ['Press ', Object.assign(document.createElement('kbd'), { textContent: 'E' }), ' ' + b]))
  }
  /** `own`: Domel says it himself. */
  say(text: string, seconds = 3.2, own = false, name?: string) { const p = el('caption'); said(p, text, name); p.classList.toggle('own', own); p.classList.add('on'); clearTimeout(this.timer); this.timer = window.setTimeout(() => p.classList.remove('on'), seconds * 1000) }
  private spoken = 0
  /** A speech bubble; `place` keeps it over somebody's head. */
  speak(text: string, seconds = 3.6, name?: string) { said(el('bubble'), text, name); this.spoken = performance.now() + seconds * 1000 }
  get speaking() { return performance.now() < this.spoken }
  /** Window pixels of the top of the head, or null when out of view. */
  place(at: { x: number; y: number } | null) {
    const p = el('bubble'), on = this.speaking && !!at; p.classList.toggle('on', on); if (!on || !at) return
    const w = p.offsetWidth, h = p.offsetHeight, x = Math.min(innerWidth - w - 12, Math.max(12, at.x - w / 2)), y = Math.min(innerHeight * 0.75 - h, Math.max(12, at.y - h - 20))
    p.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; p.style.setProperty('--tip', `${Math.min(w / 2 - 20, Math.max(20 - w / 2, at.x - x - w / 2)).toFixed(1)}px`)
  }
  private aim = 0
  /** What to do next, shown for a while in the corner; the map keeps it. */
  goal(text: string, seconds = 7) { const p = el('goal'); p.textContent = text; p.classList.add('on'); clearTimeout(this.aim); this.aim = window.setTimeout(() => p.classList.remove('on'), seconds * 1000) }
  fade(change: () => void) { const f = el('fade'); f.classList.add('on'); window.setTimeout(() => { change(); window.setTimeout(() => f.classList.remove('on'), 350) }, 400) }
}
