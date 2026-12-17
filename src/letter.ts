/** A sheet of paper over the picture. The game waits until it is put away. */
export class Letter {
  open = false
  private el = document.getElementById('letter') as HTMLElement; private done: () => void = () => {}
  constructor() { this.el.addEventListener('click', () => this.close()) }
  show(paragraphs: string[], done: () => void) {
    this.el.querySelector('div')!.replaceChildren(...paragraphs.map(t => Object.assign(document.createElement('p'), { textContent: t }))); this.done = done; this.open = true; this.el.hidden = false
    this.el.querySelector('article')!.scrollTop = 0; this.el.querySelector('button')!.focus({ preventScroll: true })
  }
  close() { if (!this.open) return; this.open = false; (document.activeElement as HTMLElement | null)?.blur(); this.el.hidden = true; this.done() }
}
