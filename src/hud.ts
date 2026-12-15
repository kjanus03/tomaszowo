/** Text over the picture: prompt, subtitle and the black screen. */
const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

export class Hud {
  private shown: string | null = null; private timer = 0
  show() { el('hud').hidden = false }
  prompt(text: string | null) {
    if (text === this.shown) return
    this.shown = text; const p = el('prompt'); p.classList.toggle('on', !!text); if (!text) return
    const [a, b] = text.split(/Press E /); p.replaceChildren(...(b === undefined ? [a] : ['Press ', Object.assign(document.createElement('kbd'), { textContent: 'E' }), ' ' + b]))
  }
  say(text: string, seconds = 3.2) { const p = el('caption'); p.textContent = text; p.classList.add('on'); clearTimeout(this.timer); this.timer = window.setTimeout(() => p.classList.remove('on'), seconds * 1000) }
  fade(change: () => void) { const f = el('fade'); f.classList.add('on'); window.setTimeout(() => { change(); window.setTimeout(() => f.classList.remove('on'), 350) }, 400) }
}
