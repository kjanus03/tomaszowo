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
    const [a, b] = text.split(/Naciśnij E/); p.replaceChildren(...(b === undefined ? [a] : ['Naciśnij ', Object.assign(document.createElement('kbd'), { textContent: 'E' }), b]))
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
  private chainLeft = -1; private can = -1
  /** The chain in the corner: every trick, then the sum and how long it still hangs in the air. */
  chain(c: { points: number; times: number; list: { text: string; points: number }[]; left: number } | null, hold: number) {
    const l = el('chain'); if (!c) { this.chainLeft = -1; return }
    if (c.list.length !== this.chainLeft) { this.chainLeft = c.list.length; l.className = ''; const li = (html: (HTMLElement | string)[], cls = '') => { const q = document.createElement('li'); q.className = cls; q.append(...html); return q }, tag = (n: string, t: string) => Object.assign(document.createElement(n), { textContent: t }); l.replaceChildren(...c.list.slice(-4).map(q => li([q.text, tag('b', `+${q.points}`)])), li([...(c.times > 1 ? [tag('i', `×${c.times}`)] : []), String(c.points * c.times), document.createElement('span')], 'sum')) }
    l.style.setProperty('--left', Math.max(0, c.left / hold).toFixed(3))
  }
  /** What became of it: paid or lost. */
  settled(how: 'paid' | 'lost', praise?: string) { const l = el('chain'); l.className = how; this.chainLeft = -1; window.setTimeout(() => { if (l.className === how) { l.replaceChildren(); l.className = '' } }, 620); if (praise) this.praise(praise); if (how === 'paid') this.again('fuel', 'plus') }
  /** Where a bullet met somebody, in window pixels; `out` when he is out of it. */
  struck(at: { x: number; y: number }, out: boolean) { const m = el('struck'); m.style.left = `${at.x.toFixed(0)}px`; m.style.top = `${at.y.toFixed(0)}px`; m.classList.toggle('out', out); this.again('struck', 'on') }
  praise(text: string) { el('praise').textContent = text; this.again('praise', 'on') }
  private again(id: string, cls: string) { const p = el(id); p.classList.remove(cls); void p.offsetWidth; p.classList.add(cls) }
  /** The can in the corner is the one from the posters: `from` is where it is drawn on the sheet of stickers. */
  tin(sheet: CanvasImageSource, [x, y, w, h]: readonly number[], name: string) { el('fuel').setAttribute('aria-label', name); for (const c of el('fuel').querySelectorAll('canvas')) { const g = c.getContext('2d')!; g.clearRect(0, 0, c.width, c.height); g.drawImage(sheet, x, y, w, h, 0, 0, c.width, c.height) } }
  /** How full, and whether he drinks. */
  fuel(x: number, drinking: boolean, ready: boolean) {
    const key = Math.round(x * 100) * 4 + (drinking ? 2 : 0) + (ready ? 1 : 0); if (key === this.can) return
    this.can = key; const f = el('fuel'); f.style.setProperty('--fill', `${(x > 0.01 ? 7 + 86 * x : 0).toFixed(1)}%`); f.classList.toggle('none', x <= 0.01); f.classList.toggle('gulp', drinking); f.classList.toggle('done', x >= 1 && !drinking); el('flow').classList.toggle('sip', ready && !drinking)
  }
  flow(on: boolean) { el('flow').hidden = !on }
  private aim = 0
  /** What to do next, shown for a while in the corner; the map keeps it. */
  goal(text: string, seconds = 7) { const p = el('goal'); p.textContent = text; p.classList.add('on'); clearTimeout(this.aim); this.aim = window.setTimeout(() => p.classList.remove('on'), seconds * 1000) }
  fade(change: () => void) { const f = el('fade'); f.classList.add('on'); window.setTimeout(() => { change(); window.setTimeout(() => f.classList.remove('on'), 350) }, 400) }
}
