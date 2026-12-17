/** Everything that is painted, printed or stuck on in the fortress, in garage 14 and on the blue car: one sheet, drawn here. */
import * as THREE from 'three'
import type { Builder } from './shapes'
import { rng } from './textures'

const W = 2048, H = 1024
/** x, y, width, height on the sheet */
const AT = {
  nobody: [0, 0, 640, 180], visitors: [640, 0, 420, 250], dog: [1060, 0, 420, 250], y2k: [1480, 0, 420, 340], eye: [0, 180, 640, 300],
  smile: [640, 250, 260, 220], side: [900, 250, 560, 130], water: [900, 380, 280, 110], not: [1180, 380, 280, 110], beans: [0, 480, 260, 160], more: [260, 480, 260, 160], n14: [520, 480, 256, 200],
  paper: [780, 490, 200, 270], map: [980, 490, 320, 300], plate: [1300, 490, 400, 100], honta: [1300, 590, 400, 90], type: [1300, 680, 340, 130], vteg: [1300, 810, 420, 110], team: [0, 640, 420, 130], strip: [0, 770, 900, 110], away: [0, 880, 900, 140],
  balloon: [1720, 350, 328, 240], sale: [900, 800, 390, 110], glyphs: [900, 915, 390, 105],
} as const
export type Sticker = keyof typeof AT

/** Sticks a picture on: bottom left, bottom right, top right, top left. */
export function stick(b: Builder, name: Sticker, p: number[][]) { const [x, y, w, h] = AT[name], e = 1.5; return b.quad(p, [255, 255, 255], [4, 0, 0, 0], [[x + e, y + h - e], [x + w - e, y + h - e], [x + w - e, y + e], [x + e, y + e]].map(([u, v]) => [u / W, 1 - v / H])) }
/** The same on a flat wall that is looked at along +y: middle x, y, z and width; the height follows. */
export function wallSticker(b: Builder, name: Sticker, x: number, y: number, z: number, w: number, tilt = 0) {
  const h = w * AT[name][3] / AT[name][2] / 2, k = w / 2, c = Math.cos(tilt), s = Math.sin(tilt); return stick(b, name, [[-k, -h], [k, -h], [k, h], [-k, h]].map(([u, v]) => [x + u * c - v * s, y, z + u * s + v * c]))
}

export async function stickers() {
  await Promise.all(['40px "Anton"', '600 40px "Barlow Condensed"', '40px "Reenie Beanie"'].map(f => document.fonts.load(f, 'ŻÓ').catch(() => [])))
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, r = rng(14)
  const on = (n: Sticker, draw: (w: number, h: number) => void) => { const [x, y, w, h] = AT[n]; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineCap = g.lineJoin = 'round'; draw(w, h); g.restore() }
  const text = (s: string, x: number, y: number, px: number, font = 'Anton', max?: number) => { g.font = `${font === 'Anton' ? '' : '600 '}${px}px "${font}", Impact, sans-serif`; g.fillText(s, x, y, max) }
  const board = (w: number, h: number, col: string) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '90,60,30' : '255,255,255'},${0.05 + 0.1 * r()})`; g.fillRect(r() * w, 0, 2 + 14 * r(), h) } for (const [x, y] of [[12, 12], [w - 12, 12], [12, h - 12], [w - 12, h - 12]]) { g.fillStyle = '#2b2b2b'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill() } }
  /** Letters with a brush, one by one, never quite straight, and the paint runs. */
  const brush = (s: string, x: number, y: number, px: number, col: string, runs = 0.3) => {
    g.fillStyle = col; g.font = `${px}px "Anton", Impact, sans-serif`; const w = [...s].map(q => g.measureText(q).width * 1.06); let at = x - w.reduce((a, b) => a + b, 0) / 2
    ;[...s].forEach((q, k) => { g.save(); g.translate(at + w[k] / 2, y + (r() - 0.5) * px * 0.1); g.rotate((r() - 0.5) * 0.12); g.fillText(q, 0, 0); if (q !== ' ' && r() < runs) g.fillRect((r() - 0.5) * w[k] * 0.4, px * 0.3, px * 0.045, px * (0.25 + 0.5 * r())); g.restore(); at += w[k] })
  }
  const RED = '#a81f16', INK = '#16171a', hand = 'Reenie Beanie'

  on('nobody', (w, h) => { board(w, h, '#d9d2c0'); brush('NOBODY LIVES HERE', w / 2, h / 2 - 8, 92, RED) })
  on('visitors', (w, h) => { board(w, h, '#e4dcc6'); brush('NO VISITORS', w / 2, 74, 78, INK, 0.1); brush('SINCE 1989', w / 2, 174, 80, RED) })
  on('dog', (w, h) => { board(w, h, '#e7c531'); g.fillStyle = INK; text('BEWARE OF THE', w / 2, 52, 56); text('DOG', w / 2, 128, 84); g.strokeStyle = RED; g.lineWidth = 13; g.beginPath(); g.moveTo(126, 116); g.lineTo(300, 144); g.moveTo(134, 148); g.lineTo(290, 108); g.stroke(); brush('ME', w / 2, 206, 72, RED, 0.6) })
  on('y2k', (w, h) => { board(w, h, '#20242a'); g.fillStyle = '#e9e6da'; text('THE COMPUTERS STOP IN', w / 2, 36, 37, 'Barlow Condensed', w - 40); g.fillStyle = '#ffcf3a'; text('163', w / 2 - 6, 150, 178); g.fillStyle = '#e9e6da'; text('DAYS', w / 2, 262, 54); g.strokeStyle = '#e9e6da'; g.lineWidth = 4; for (let k = 0; k < 24; k++) { const x = 40 + k * 14 + Math.floor(k / 5) * 8, y = 300; g.beginPath(); if (k % 5 === 4) { g.moveTo(x - 60, y + 22); g.lineTo(x - 6, y + 4) } else { g.moveTo(x, y); g.lineTo(x + 2, y + 27) } g.stroke() } })
  on('eye', (w, h) => { brush('I SEE YOU', w / 2, h / 2 + 62, 130, '#1a1a1c', 0.45); g.strokeStyle = '#1a1a1c'; g.lineWidth = 12; g.beginPath(); g.moveTo(w / 2 - 120, 62); g.quadraticCurveTo(w / 2, -30, w / 2 + 120, 62); g.quadraticCurveTo(w / 2, 140, w / 2 - 120, 62); g.stroke(); g.fillStyle = RED; g.beginPath(); g.arc(w / 2, 58, 30, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(w / 2, 58, 12, 0, 7); g.fill() })
  on('smile', (w, h) => { board(w, h, '#eceae2'); g.fillStyle = INK; text('SMILE', w / 2, 62, 82); g.fillStyle = RED; text('NO. STOP.', w / 2, 152, 58) })
  on('side', (w, h) => { board(w, h, '#cfc7b2'); brush('THIS SIDE IS ALSO WATCHED', w / 2, h / 2 - 4, 54, INK, 0.2) })
  on('water', (w, h) => { g.fillStyle = '#eceae2'; g.fillRect(0, 0, w, h); g.fillStyle = INK; text('WATER', w / 2, h / 2, 80) }); on('not', (w, h) => { g.fillStyle = '#eceae2'; g.fillRect(0, 0, w, h); g.fillStyle = RED; text('NOT WATER', w / 2, h / 2, 64) })
  for (const [n, t, s] of [['beans', 'BEANS', '24 TINS'], ['more', 'BEANS', 'MORE TINS']] as const) on(n, (w, h) => { g.fillStyle = '#b08a5a'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a2512'; text(t, w / 2, 66, 78); text(s, w / 2, 128, 30, 'Barlow Condensed') })
  on('n14', () => { g.strokeStyle = '#1c2f63'; g.lineWidth = 20; for (const s of [[[40, 56], [84, 28], [80, 172]], [[196, 174], [200, 28], [116, 128], [240, 126]]]) { g.beginPath(); for (const [x, y] of s) g.lineTo(x, y); g.stroke() } })
  on('paper', (w, h) => { g.fillStyle = '#f3efe0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a9c2d8'; g.lineWidth = 1; for (let k = 10; k < h; k += 12) { g.beginPath(); g.moveTo(0, k); g.lineTo(w, k); g.moveTo(k, 0); g.lineTo(k, h); g.stroke() } g.fillStyle = '#1c2f63'; g.textAlign = 'left'; ['Domel,', 'you kicked my door', 'I am afraid', 'of Kamil', 'the blue car'].forEach((t, k) => text(t, 16, 34 + k * 46, k ? 36 : 46, hand)) })
  on('map', (w, h) => { g.fillStyle = '#d7d9b4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8fae7a'; g.lineWidth = 26; g.beginPath(); g.moveTo(0, 60); g.quadraticCurveTo(150, 130, 320, 70); g.stroke(); g.strokeStyle = '#7fa6c9'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 210); g.quadraticCurveTo(120, 150, 320, 220); g.stroke(); g.strokeStyle = RED; g.lineWidth = 6; g.setLineDash([16, 12]); g.beginPath(); g.moveTo(44, 46); g.lineTo(110, 130); g.lineTo(226, 236); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(240, 250, 26, 0, 7); g.stroke(); g.fillStyle = INK; text('BUKOWINA', 216, 190, 34, 'Barlow Condensed'); g.fillStyle = RED; text('?', 290, 250, 64); g.strokeStyle = '#0003'; g.lineWidth = 2; for (const k of [107, 214]) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, h); g.stroke() } })
  on('plate', (w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = INK; text('FZG 1414', w / 2, h / 2 + 4, 92, 'Barlow Condensed', w - 40) })
  on('honta', (w, h) => { g.fillStyle = '#f1f1ee'; text('HONTA', w / 2, h / 2 + 2, 84) })
  on('type', (w, h) => { g.fillStyle = '#d62b1f'; text('TYPE Ż', w / 2, h / 2 + 8, 104) })
  on('vteg', (w, h) => { g.fillStyle = '#f1f1ee'; text('DOHC', 92, h / 2, 64, 'Barlow Condensed'); g.fillStyle = '#d62b1f'; text('VTEG', w / 2 + 92, h / 2, 92) })
  on('team', (w, h) => { g.fillStyle = '#f2c22b'; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 4, h / 2 - 4, 0, 0, 7); g.fill(); g.fillStyle = INK; text('ŻUBR', w / 2, 52, 66); text('RACING 2000', w / 2, 98, 28, 'Barlow Condensed') })
  on('strip', (w, h) => { g.fillStyle = '#14161c'; g.fillRect(0, 0, w, h); g.fillStyle = '#f1f1ee'; text('T O M A S Z O W O   R A C I N G', w / 2, h / 2 + 2, 68, 'Barlow Condensed', w - 60) })
  on('away', (w, h) => { brush('GO AWAY. GO AWAY.', w / 2, h / 2 - 10, 100, '#8f1b14', 0.5) })
  on('balloon', (w, h) => { board(w, h, '#e8e6dc'); g.fillStyle = '#1b3d7a'; g.fillRect(0, 0, w, 44); g.fillStyle = '#f1f1ee'; text('INSTITUTE OF WEATHER', w / 2, 24, 27, 'Barlow Condensed'); g.fillStyle = INK; text('WEATHER', w / 2, 88, 62); text('BALLOON', w / 2, 150, 62); text('Nothing to see. Ride on.', w / 2, 208, 28, 'Barlow Condensed') })
  on('sale', w => { brush('FOR SALE', w / 2, 34, 62, '#ece9df', 0.5); brush('ONE OWNER', w / 2, 88, 34, '#ece9df', 0.1) })
  on('glyphs', (_, h) => { g.strokeStyle = '#22343a'; g.fillStyle = '#22343a'; g.lineWidth = 7; for (let k = 0; k < 6; k++) { const x = 38 + k * 63, y = h / 2, a = r() * 6, q = 17 + r() * 7; g.beginPath(); g.arc(x, y, q, a, a + 2.4 + r() * 2.4); g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 33, y + Math.sin(a) * 33); g.stroke(); g.beginPath(); g.arc(x + Math.cos(a + 3) * 30, y + Math.sin(a + 3) * 30, 6, 0, 7); g.fill() } })
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
