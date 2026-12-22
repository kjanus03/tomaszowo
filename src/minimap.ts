/** The drawn map: a small round one that turns with the bike, and the same sheet opened over the whole window. */
import type { Bike } from './bike'
import type { MapData, Point } from './frame'

export interface View { cx: number; cy: number; heading: number; scale: number; size: number }
export interface Area { x0: number; y0: number; x1: number; y1: number }
const CORE: Area = { x0: -500, y0: -410, x1: 700, y1: 550 }, SHEET: Area = { x0: -1100, y0: -880, x1: 1300, y1: 1020 }, PX = 1.6
const SMALL = 190, ACROSS = 220, INK = '#101114', PAPER = '#f4efe2'
const C = { ground: '#4b4d3c', wood: '#33462e', paved: '#77736a', edge: '#23241f', road: '#e2d8bd', path: '#a39a82', house: '#8f8b84', roof: '#2a2a2b' }
const BADGE: Record<string, string> = { bottle: '#b8f01e', bell: '#ffb32c', gate: '#e0432b', echo: '#5cc8f2', bus: '#f39ac0', school: '#62d9a8', garage: '#b9a7ff', sun: '#ffe14d', swing: '#ff8f6b', hill: '#a9b8e8', fort: '#c9d2d6' }

/** Metres to canvas pixels; the direction `heading` points up. */
export function project(x: number, y: number, v: View): [number, number] {
  const dx = x - v.cx, dy = y - v.cy, s = Math.sin(v.heading), c = Math.cos(v.heading)
  return [v.size / 2 + (dx * c + dy * s) * v.scale, v.size / 2 - (dy * c - dx * s) * v.scale]
}
/** Pulls a point outside the round map onto its rim. */
export function rim([x, y]: [number, number], size: number, inset: number): [number, number] {
  const m = size / 2, d = Math.hypot(x - m, y - m), r = m - inset
  return d <= r ? [x, y] : [m + (x - m) * r / d, m + (y - m) * r / d]
}
export function streetNames(roads: MapData['roads'], a: Area) {
  const best = new Map<string, { name: string; x: number; y: number; angle: number; length: number }>()
  for (const r of roads) if (r.name) for (let i = 1; i < r.xy.length; i++) {
    const [p, q] = [r.xy[i - 1], r.xy[i]], x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, length = Math.hypot(q[0] - p[0], q[1] - p[1])
    if (x < a.x0 || x > a.x1 || y < a.y0 || y > a.y1 || length <= (best.get(r.name)?.length ?? 0)) continue
    let angle = Math.atan2(q[1] - p[1], q[0] - p[0]); if (angle > Math.PI / 2) angle -= Math.PI; if (angle <= -Math.PI / 2) angle += Math.PI
    best.set(r.name, { name: r.name, x, y, angle, length })
  }
  return [...best.values()]
}

/** In software: copying between a canvas on the graphics card and one in memory every frame costs far more than the drawing. */
const pen = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!

/** Draws the village once; both maps copy from this sheet. */
function drawSheet(d: MapData) {
  const c = document.createElement('canvas'), S = SHEET; c.width = (S.x1 - S.x0) * PX; c.height = (S.y1 - S.y0) * PX
  const g = pen(c); g.fillStyle = C.ground; g.fillRect(0, 0, c.width, c.height); g.setTransform(PX, 0, 0, -PX, -S.x0 * PX, S.y1 * PX); g.lineJoin = g.lineCap = 'round'
  const line = (xy: [number, number][]) => { g.beginPath(); for (const [x, y] of xy) g.lineTo(x, y) }, fill = (xy: [number, number][], colour: string) => { line(xy); g.closePath(); g.fillStyle = colour; g.fill() }
  for (const w of d.woods) fill(w, C.wood)
  for (const p of d.paved) fill(p, C.paved)
  const wide = d.roads.filter(r => r.width > 2.6), thin = d.roads.filter(r => r.width <= 2.6), stroke = (rs: MapData['roads'], colour: string, w: (x: number) => number) => { g.strokeStyle = colour; for (const r of rs) { line(r.xy); g.lineWidth = w(r.width); g.stroke() } }
  stroke(thin, C.path, () => 2); stroke(wide, C.edge, w => w * 1.15 + 4); stroke(wide, C.road, w => w * 1.15 + 1)
  for (const b of d.buildings) { g.save(); g.translate(1.6, -1.6); fill(b, C.roof); g.restore(); fill(b, C.house); line(b); g.closePath(); g.strokeStyle = C.roof; g.lineWidth = 0.9; g.stroke() }
  return c
}

/** The next step of the story is pink, so that it stands out from the rest. */
const tint = (id: string) => id === 'story:again' ? '#ff8a3c' : id === 'story:reread' ? PAPER : id.startsWith('story:') ? '#ff4fa0' : BADGE[id] ?? PAPER
/** A round badge with a small drawing, radius 11 at `k` = 1. */
function badge(g: CanvasRenderingContext2D, id: string, x: number, y: number, k: number) {
  g.save(); g.translate(x, y); g.scale(k, k); g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fillStyle = tint(id); g.fill()
  g.fillStyle = g.strokeStyle = INK; g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath()
  if (id === 'bottle') { g.rotate(0.5); g.roundRect(-2.4, -1.5, 4.8, 7.5, 1.2); g.rect(-1, -6.5, 2, 5.5); g.fill() }
  else if (id === 'bell') { g.moveTo(-5, 3); g.quadraticCurveTo(-3.4, 1, -3.4, -2); g.arc(0, -2, 3.4, Math.PI, 0); g.quadraticCurveTo(3.4, 1, 5, 3); g.closePath(); g.fill(); g.beginPath(); g.arc(0, 4.6, 1.5, 0, 7); g.fill() }
  else if (id === 'gate') { for (const i of [-4.5, 0, 4.5]) { g.moveTo(i, -4.5); g.lineTo(i, 5) } g.moveTo(-5.5, -2); g.lineTo(5.5, -2); g.moveTo(-5.5, 2.4); g.lineTo(5.5, 2.4); g.stroke() }
  else if (id === 'echo') { g.arc(-5, 0, 1.6, 0, 7); g.fill(); for (const r of [4.5, 8]) { g.beginPath(); g.arc(-4.5, 0, r, -0.75, 0.75); g.stroke() } }
  else if (id === 'school') { g.moveTo(0, -3.4); g.lineTo(0, 5); g.moveTo(0, -3.4); g.quadraticCurveTo(-3, -5.4, -6, -4); g.lineTo(-6, 4.2); g.quadraticCurveTo(-3, 3, 0, 5); g.quadraticCurveTo(3, 3, 6, 4.2); g.lineTo(6, -4); g.quadraticCurveTo(3, -5.4, 0, -3.4); g.stroke() }
  else if (id === 'garage') { g.moveTo(-6, 5); g.lineTo(-6, -2.5); g.lineTo(0, -6); g.lineTo(6, -2.5); g.lineTo(6, 5); for (const i of [-0.8, 2, 4.8]) { g.moveTo(-3, i); g.lineTo(3, i) } g.stroke() }
  else if (id === 'story:again') { g.moveTo(0, -6.5); g.bezierCurveTo(1, -3, 5, -1.5, 4.4, 2.4); g.bezierCurveTo(4, 5.4, -4, 5.4, -4.4, 2.4); g.bezierCurveTo(-4.6, 0, -2.6, -0.6, -2.2, -2.6); g.bezierCurveTo(-1, -2, -0.4, -4, 0, -6.5); g.fill() }
  else if (id === 'story:reread') { g.rect(-6, -4.2, 12, 8.4); g.moveTo(-6, -4.2); g.lineTo(0, 1); g.lineTo(6, -4.2); g.stroke() }
  else if (id === 'fort') { g.moveTo(-6, 5); g.lineTo(-6, -4.5); g.lineTo(6, -4.5); g.lineTo(6, 5); g.closePath(); g.stroke(); g.beginPath(); g.ellipse(0, 0.3, 4, 2.6, 0, 0, 7); g.fill(); g.beginPath(); g.fillStyle = BADGE.fort; g.arc(0, 0.3, 1.2, 0, 7); g.fill() }
  else if (id.startsWith('story:')) { for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 3 : 7; g.lineTo(Math.cos(a) * r, Math.sin(a) * r) } g.closePath(); g.fill() }
  else if (id === 'hill') { g.moveTo(-7, 5.5); g.quadraticCurveTo(0, -5, 7, 5.5); g.stroke(); g.beginPath(); g.moveTo(1.5, -7.5); g.lineTo(-1.5, -3); g.lineTo(1, -3); g.lineTo(-1, 1); g.stroke() }
  else if (id === 'swing') { g.moveTo(-6, 5.5); g.lineTo(-4, -5); g.lineTo(4, -5); g.lineTo(6, 5.5); g.moveTo(-1.8, -5); g.lineTo(-1.8, 2); g.moveTo(1.8, -5); g.lineTo(1.8, 2); g.moveTo(-2.6, 2.4); g.lineTo(2.6, 2.4); g.stroke() }
  else if (id === 'sun') { g.arc(0, 0, 3.2, 0, 7); g.fill(); g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.moveTo(Math.cos(a) * 5, Math.sin(a) * 5); g.lineTo(Math.cos(a) * 7, Math.sin(a) * 7) } g.stroke() }
  else { g.roundRect(-5.5, -4.5, 11, 8, 1.5); g.fill(); g.beginPath(); g.arc(-3, 4.4, 1.6, 0, 7); g.arc(3, 4.4, 1.6, 0, 7); g.fill(); g.fillStyle = BADGE.bus; g.fillRect(-4, -3, 3.4, 2.8); g.fillRect(0.6, -3, 3.4, 2.8) }
  g.restore()
}
function arrow(g: CanvasRenderingContext2D, x: number, y: number, angle: number, k: number, colour: string) {
  g.save(); g.translate(x, y); g.rotate(angle); g.scale(k, k); g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 4.5); g.lineTo(-8, 9); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.fillStyle = colour; g.fill(); g.restore()
}

type At = Pick<Bike, 'x' | 'y' | 'heading'>
/** Drawing the map costs a few milliseconds, so it waits until there is something new to see. `shape`: anything that forces a new picture. */
export class Redraw {
  private x = Infinity; private y = 0; private heading = 0; private at = -Infinity; private shape = ''
  due(b: At, now: number, shape: string) {
    if (shape === this.shape && (now - this.at < 1 / 31 || (Math.hypot(b.x - this.x, b.y - this.y) < 0.3 && Math.abs(b.heading - this.heading) < 0.004))) return false
    this.x = b.x; this.y = b.y; this.heading = b.heading; this.at = now; this.shape = shape; return true
  }
}

export class Minimap {
  open = false
  /** something else is on the screen: M does nothing */
  locked = false
  /** what the player is after, written on the open map */
  goal: string | null = null
  private el = document.getElementById('map') as HTMLButtonElement; private canvas = this.el.querySelector('canvas')!; private g = pen(this.canvas)
  private redraw = new Redraw(); private sheet: HTMLCanvasElement; private names: ReturnType<typeof streetNames>
  constructor(map: MapData, public points: Point[], private colour = '#fff') {
    this.sheet = drawSheet(map); this.names = streetNames(map.roads, CORE)
    // Space slides the bike: the map must not keep the focus after a click.
    this.el.addEventListener('click', () => { this.toggle(); this.el.blur() })
    addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || this.el.hidden) return; if (e.code === 'KeyM' || (e.code === 'Escape' && this.open)) this.toggle() })
  }
  show() { this.el.hidden = false }
  toggle() { if (this.locked && !this.open) return; this.open = !this.open; this.el.classList.toggle('full', this.open); this.el.setAttribute('aria-expanded', String(this.open)); this.el.setAttribute('aria-label', this.open ? 'Close the map' : 'Open the map') }

  /** `now` in seconds. */
  update(b: Bike, now: number) {
    const dpr = Math.min(devicePixelRatio, 2), w = this.open ? innerWidth : SMALL, h = this.open ? innerHeight : SMALL, c = this.canvas, g = this.g
    if (!this.redraw.due(b, now, `${w} ${h} ${dpr} ${this.goal} ${this.points.map(p => p.id)}`)) return
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr) }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = C.ground; g.fillRect(0, 0, w, h); this.open ? this.drawFull(g, b, w, h) : this.drawSmall(g, b)
  }
  private copy(g: CanvasRenderingContext2D, v: View) {
    const k = v.scale / PX, m = v.size / 2; g.save(); g.translate(m, m); g.rotate(v.heading); g.scale(k, k); g.translate(-(v.cx - SHEET.x0) * PX, -(SHEET.y1 - v.cy) * PX); g.drawImage(this.sheet, 0, 0); g.restore()
  }
  private patch = document.createElement('canvas'); private around = { x: Infinity, y: 0 }
  /** The small map copies from a piece of the sheet, taken again every 60 m. */
  private copyNear(g: CanvasRenderingContext2D, v: View) {
    const p = this.patch, half = ACROSS / 2 + 70, n = Math.ceil(half * 2 * PX), k = v.scale / PX
    if (Math.hypot(v.cx - this.around.x, v.cy - this.around.y) > 60) { this.around = { x: v.cx, y: v.cy }; p.width = p.height = n; const q = pen(p); q.fillStyle = C.ground; q.fillRect(0, 0, n, n); q.drawImage(this.sheet, -(v.cx - half - SHEET.x0) * PX, -(SHEET.y1 - v.cy - half) * PX) }
    g.save(); g.translate(v.size / 2, v.size / 2); g.rotate(v.heading); g.scale(k, k); g.translate(-(v.cx - this.around.x + half) * PX, -(this.around.y - v.cy + half) * PX); g.drawImage(p, 0, 0); g.restore()
  }
  private drawSmall(g: CanvasRenderingContext2D, b: Bike) {
    const v = { cx: b.x, cy: b.y, heading: b.heading, scale: SMALL / ACROSS, size: SMALL }; this.copyNear(g, v)
    for (const p of this.points) badge(g, p.id, ...rim(project(p.x, p.y, v), SMALL, 17), 0.95)
    const [nx, ny] = rim(project(b.x, b.y + 1e4, v), SMALL, 13); g.font = '600 15px "Barlow Condensed"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = INK; g.strokeText('N', nx, ny); g.fillStyle = PAPER; g.fillText('N', nx, ny)
    arrow(g, SMALL / 2, SMALL / 2, 0, 0.85, this.colour)
  }
  private drawFull(g: CanvasRenderingContext2D, b: Bike, w: number, h: number) {
    const scale = Math.min(w / (CORE.x1 - CORE.x0), (h - 20) / (CORE.y1 - CORE.y0)), size = Math.max(w, h), v = { cx: (CORE.x0 + CORE.x1) / 2, cy: (CORE.y0 + CORE.y1) / 2, heading: 0, scale, size }
    g.save(); g.translate((w - size) / 2, (h - size) / 2); this.copy(g, v); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
    const write = (t: string, x: number, y: number, px: number, font = 'Barlow Condensed', fill = PAPER) => { g.font = `600 ${px}px "${font}", sans-serif`; g.lineWidth = px * 0.3; g.lineJoin = 'round'; g.strokeStyle = INK; g.strokeText(t, x, y); g.fillStyle = fill; g.fillText(t, x, y) }
    const px = Math.max(14, Math.min(21, scale * 17))
    for (const n of this.names) { const [x, y] = project(n.x, n.y, v); g.save(); g.translate(x, y); g.rotate(-n.angle); write(n.name, 0, 0, px); g.restore() }
    for (const p of this.points) { const [x, y] = project(p.x, p.y, v); badge(g, p.id, x, y, 1.35); write(p.label, x, y + 27, px * 1.12, 'Barlow Condensed', tint(p.id)) }
    arrow(g, ...project(b.x, b.y, v), -b.heading, 1.25, this.colour); g.restore()
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.save(); g.translate(34, 50); g.rotate(-0.035); write('TOMASZOWO', 0, 0, Math.min(58, w / 12), 'Anton'); g.restore(); if (this.goal) { g.fillStyle = INK; g.font = '600 26px "Barlow Condensed", sans-serif'; const l = g.measureText(this.goal).width; g.fillRect(34, 92, l + 40, 42); g.fillStyle = '#ff4fa0'; g.fillRect(34, 92, 11, 42); g.fillStyle = PAPER; g.fillText(this.goal, 59, 114) } write('M or click to close', 36, h - 34, 20)
  }
}
