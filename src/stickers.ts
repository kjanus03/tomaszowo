/** Everything that is painted, printed or stuck on in the fortress, in garage 14, on the blue car, the wrecks, the yellow vans and in Tomaszowo 2: one sheet, drawn here. */
import * as THREE from 'three'
import type { Builder } from './shapes'
import { rng } from './textures'

const W = 2048, H = 2560
/** x, y, width, height on the sheet */
export const AT = {
  nobody: [0, 0, 640, 180], visitors: [640, 0, 420, 250], dog: [1060, 0, 420, 250], y2k: [1480, 0, 420, 340], eye: [0, 180, 640, 300],
  smile: [640, 250, 260, 220], side: [900, 250, 560, 130], water: [900, 380, 280, 110], not: [1180, 380, 280, 110], beans: [0, 480, 260, 160], more: [260, 480, 260, 160], n14: [520, 480, 256, 200],
  paper: [780, 490, 200, 270], map: [980, 490, 320, 300], plate: [1300, 490, 400, 100], honta: [1300, 590, 400, 90], type: [1300, 680, 340, 130], vteg: [1300, 810, 420, 110], team: [0, 640, 420, 130], strip: [0, 770, 900, 110], away: [0, 880, 900, 140],
  balloon: [1720, 350, 328, 240], sale: [900, 800, 390, 110], glyphs: [900, 915, 390, 105],
  ciuchex: [0, 1024, 1000, 330], soda: [1000, 1024, 760, 1000], skinder: [0, 1360, 380, 150], price: [380, 1360, 380, 240], rear: [0, 1610, 760, 150], can: [760, 1360, 220, 300], vplate: [0, 1770, 400, 100], weather: [0, 1880, 960, 160], kompot: [1770, 1040, 220, 300], school: [1770, 1360, 270, 110], gas: [1770, 1480, 270, 110], meteo: [1770, 1600, 270, 110], zero: [1770, 1720, 270, 110],
  t2: [0, 2048, 1200, 170], etap: [1200, 2048, 848, 170], site: [0, 2218, 640, 342], vote: [640, 2218, 300, 342], skip: [940, 2218, 500, 120], three: [1440, 2218, 200, 240], mesh: [1640, 2218, 256, 256],
  tani: [940, 2342, 500, 104], people: [940, 2450, 500, 104], moon: [1440, 2474, 608, 84], cess: [420, 690, 360, 78], to0: [1896, 2218, 150, 110], to1: [1896, 2330, 150, 110],
} as const
export type Sticker = keyof typeof AT

/** Sticks a picture on: bottom left, bottom right, top right, top left. */
export function stick(b: Builder, name: Sticker, p: number[][]) { const [x, y, w, h] = AT[name], e = 1.5; return b.quad(p, [255, 255, 255], [4, 0, 0, 0], [[x + e, y + h - e], [x + w - e, y + h - e], [x + w - e, y + e], [x + e, y + e]].map(([u, v]) => [u / W, 1 - v / H])) }
/** The same on a flat wall that is looked at along +y: middle x, y, z and width; the height follows. */
export function wallSticker(b: Builder, name: Sticker, x: number, y: number, z: number, w: number, tilt = 0) {
  const h = w * AT[name][3] / AT[name][2] / 2, k = w / 2, c = Math.cos(tilt), s = Math.sin(tilt); return stick(b, name, [[-k, -h], [k, -h], [k, h], [-k, h]].map(([u, v]) => [x + u * c - v * s, y, z + u * s + v * c]))
}

/** The same on something round: `on` says where the point u, v of a picture `w` wide lies and which way the skin looks there. */
export function roundSticker(b: Builder, name: Sticker, w: number, on: (u: number, v: number) => [number[], number[]], n = 14) {
  const [x, y, a, c] = AT[name], h = w * c / a, m = Math.max(2, Math.round(n * h / w)), e = 1.5; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([p, r]) => [p / n, r / m]), at = q.map(([p, r]) => on((p - 0.5) * w, (r - 0.5) * h)), k = b.v.length; b.quad(at.map(s => s[0]), [255, 255, 255], [4, 0, 0, 0], q.map(([p, r]) => [(x + e + p * (a - 2 * e)) / W, 1 - (y + c - e - r * (c - 2 * e)) / H])); at.forEach((s, t) => { b.v[k + t][3] = s[1][0]; b.v[k + t][4] = s[1][1]; b.v[k + t][5] = s[1][2] }) }
  return b
}

export async function stickers() {
  await Promise.all(['40px "Anton"', '600 40px "Barlow Condensed"', '600 40px "Caveat"'].map(f => document.fonts.load(f, 'ŻÓ').catch(() => [])))
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, r = rng(14)
  const on = (n: Sticker, draw: (w: number, h: number) => void) => { const [x, y, w, h] = AT[n]; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineCap = g.lineJoin = 'round'; draw(w, h); g.restore() }
  const text = (s: string, x: number, y: number, px: number, font = 'Anton', max?: number) => { g.font = `${font === 'Anton' ? '' : '600 '}${px}px "${font}", Impact, sans-serif`; g.fillText(s, x, y, max) }
  const board = (w: number, h: number, col: string) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '90,60,30' : '255,255,255'},${0.05 + 0.1 * r()})`; g.fillRect(r() * w, 0, 2 + 14 * r(), h) } for (const [x, y] of [[12, 12], [w - 12, 12], [12, h - 12], [w - 12, h - 12]]) { g.fillStyle = '#2b2b2b'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill() } }
  /** Letters with a brush, one by one, never quite straight, and the paint runs. */
  const brush = (s: string, x: number, y: number, px: number, col: string, runs = 0.3) => {
    g.fillStyle = col; g.font = `${px}px "Anton", Impact, sans-serif`; const w = [...s].map(q => g.measureText(q).width * 1.06); let at = x - w.reduce((a, b) => a + b, 0) / 2
    ;[...s].forEach((q, k) => { g.save(); g.translate(at + w[k] / 2, y + (r() - 0.5) * px * 0.1); g.rotate((r() - 0.5) * 0.12); g.fillText(q, 0, 0); if (q !== ' ' && r() < runs) g.fillRect((r() - 0.5) * w[k] * 0.4, px * 0.3, px * 0.045, px * (0.25 + 0.5 * r())); g.restore(); at += w[k] })
  }
  const RED = '#a81f16', INK = '#16171a', hand = 'Caveat'

  on('nobody', (w, h) => { board(w, h, '#d9d2c0'); brush('NIKT TU NIE MIESZKA', w / 2, h / 2 - 8, 82, RED) })
  on('visitors', (w, h) => { board(w, h, '#e4dcc6'); brush('ZAKAZ WSTĘPU', w / 2, 74, 74, INK, 0.1); brush('OD 1989', w / 2, 174, 80, RED) })
  on('dog', (w, h) => { board(w, h, '#e7c531'); g.fillStyle = INK; text('UWAGA, ZŁY', w / 2, 52, 56); text('PIES', w / 2, 128, 84); g.strokeStyle = RED; g.lineWidth = 13; g.beginPath(); g.moveTo(126, 116); g.lineTo(300, 144); g.moveTo(134, 148); g.lineTo(290, 108); g.stroke(); brush('JA', w / 2, 206, 72, RED, 0.6) })
  on('y2k', (w, h) => { board(w, h, '#20242a'); g.fillStyle = '#e9e6da'; text('KOMPUTERY STANĄ ZA', w / 2, 36, 37, 'Barlow Condensed', w - 40); g.fillStyle = '#ffcf3a'; text('195', w / 2 - 6, 150, 178); g.fillStyle = '#e9e6da'; text('DNI', w / 2, 262, 54); g.strokeStyle = '#e9e6da'; g.lineWidth = 4; for (let k = 0; k < 24; k++) { const x = 40 + k * 14 + Math.floor(k / 5) * 8, y = 300; g.beginPath(); if (k % 5 === 4) { g.moveTo(x - 60, y + 22); g.lineTo(x - 6, y + 4) } else { g.moveTo(x, y); g.lineTo(x + 2, y + 27) } g.stroke() } })
  on('moon', (w, h) => { brush('KSIĘŻYC ALBO NIC', w / 2, h / 2, 76, '#a81f16', 0.15) }); on('cess', (w, h) => { board(w, h, '#d9d2c0'); brush('SZAMBO. TYLKO SZAMBO.', w / 2, h / 2, 40, INK, 0.1) })
  for (const [n, a, b] of [['to0', 'WARSZAWA', ''], ['to1', 'ZIELONA', 'GÓRA']] as const) on(n, (w, h) => { board(w, h, '#e9e6da'); g.fillStyle = INK; if (b) { text(a, w / 2, 34, 40, 'Barlow Condensed', w - 20); text(b, w / 2, 78, 40, 'Barlow Condensed', w - 20) } else text(a, w / 2, h / 2, 46, 'Barlow Condensed', w - 14) })
  on('eye', (w, h) => { brush('WIDZĘ CIĘ', w / 2, h / 2 + 62, 130, '#1a1a1c', 0.45); g.strokeStyle = '#1a1a1c'; g.lineWidth = 12; g.beginPath(); g.moveTo(w / 2 - 120, 62); g.quadraticCurveTo(w / 2, -30, w / 2 + 120, 62); g.quadraticCurveTo(w / 2, 140, w / 2 - 120, 62); g.stroke(); g.fillStyle = RED; g.beginPath(); g.arc(w / 2, 58, 30, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(w / 2, 58, 12, 0, 7); g.fill() })
  on('smile', (w, h) => { board(w, h, '#eceae2'); g.fillStyle = INK; text('UŚMIECH?', w / 2, 62, 62); g.fillStyle = RED; text('NIE. PRZESTAŃ.', w / 2, 152, 38) })
  on('side', (w, h) => { board(w, h, '#cfc7b2'); brush('TĘ STRONĘ TEŻ WIDZĘ', w / 2, h / 2 - 4, 60, INK, 0.2) })
  on('water', (w, h) => { g.fillStyle = '#eceae2'; g.fillRect(0, 0, w, h); g.fillStyle = INK; text('WODA', w / 2, h / 2, 80) }); on('not', (w, h) => { g.fillStyle = '#eceae2'; g.fillRect(0, 0, w, h); g.fillStyle = RED; text('NIE WODA', w / 2, h / 2, 64) })
  for (const [n, t, s] of [['beans', 'FASOLKA', '24 PUSZKI'], ['more', 'FASOLKA', 'JESZCZE WIĘCEJ']] as const) on(n, (w, h) => { g.fillStyle = '#b08a5a'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a2512'; text(t, w / 2, 66, 64); text(s, w / 2, 128, 30, 'Barlow Condensed') })
  on('n14', () => { g.strokeStyle = '#1c2f63'; g.lineWidth = 20; for (const s of [[[40, 56], [84, 28], [80, 172]], [[196, 174], [200, 28], [116, 128], [240, 126]]]) { g.beginPath(); for (const [x, y] of s) g.lineTo(x, y); g.stroke() } })
  on('paper', (w, h) => { g.fillStyle = '#f3efe0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a9c2d8'; g.lineWidth = 1; for (let k = 10; k < h; k += 12) { g.beginPath(); g.moveTo(0, k); g.lineTo(w, k); g.moveTo(k, 0); g.lineTo(k, h); g.stroke() } g.fillStyle = '#1c2f63'; g.textAlign = 'left'; ['Domel,', 'wykopałeś drzwi', 'boję się', 'Kamila', 'niebieskie auto'].forEach((t, k) => text(t, 16, 34 + k * 46, k ? 36 : 46, hand)) })
  on('map', (w, h) => { g.fillStyle = '#d7d9b4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8fae7a'; g.lineWidth = 26; g.beginPath(); g.moveTo(0, 60); g.quadraticCurveTo(150, 130, 320, 70); g.stroke(); g.strokeStyle = '#7fa6c9'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 210); g.quadraticCurveTo(120, 150, 320, 220); g.stroke(); g.strokeStyle = RED; g.lineWidth = 6; g.setLineDash([16, 12]); g.beginPath(); g.moveTo(44, 46); g.lineTo(110, 130); g.lineTo(226, 236); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(240, 250, 26, 0, 7); g.stroke(); g.fillStyle = INK; text('BUKOWINA', 216, 190, 34, 'Barlow Condensed'); g.fillStyle = RED; text('?', 290, 250, 64); g.strokeStyle = '#0003'; g.lineWidth = 2; for (const k of [107, 214]) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, h); g.stroke() } })
  on('plate', (w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = INK; text('FZG 1414', w / 2, h / 2 + 4, 92, 'Barlow Condensed', w - 40) })
  on('honta', (w, h) => { g.fillStyle = '#f1f1ee'; text('HONTA', w / 2, h / 2 + 2, 84) })
  on('type', (w, h) => { g.fillStyle = '#d62b1f'; text('TYPE Ż', w / 2, h / 2 + 8, 104) })
  on('vteg', (w, h) => { g.fillStyle = '#f1f1ee'; text('DOHC', 92, h / 2, 64, 'Barlow Condensed'); g.fillStyle = '#d62b1f'; text('VTEG', w / 2 + 92, h / 2, 92) })
  on('team', (w, h) => { g.fillStyle = '#f2c22b'; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 4, h / 2 - 4, 0, 0, 7); g.fill(); g.fillStyle = INK; text('ŻUBR', w / 2, 52, 66); text('RACING 2000', w / 2, 98, 28, 'Barlow Condensed') })
  on('strip', (w, h) => { g.fillStyle = '#14161c'; g.fillRect(0, 0, w, h); g.fillStyle = '#f1f1ee'; text('T O M A S Z O W O   R A C I N G', w / 2, h / 2 + 2, 68, 'Barlow Condensed', w - 60) })
  on('away', (w, h) => { brush('IDŹ STĄD. IDŹ STĄD.', w / 2, h / 2 - 10, 96, '#8f1b14', 0.5) })
  on('balloon', (w, h) => { board(w, h, '#e8e6dc'); g.fillStyle = '#1b3d7a'; g.fillRect(0, 0, w, 44); g.fillStyle = '#f1f1ee'; text('INSTYTUT POGODY', w / 2, 24, 27, 'Barlow Condensed'); g.fillStyle = INK; text('BALON', w / 2, 88, 62); text('POGODOWY', w / 2, 150, 62); text('Nie ma na co patrzeć.', w / 2, 208, 28, 'Barlow Condensed') })
  on('sale', w => { brush('SPRZEDAM', w / 2, 34, 62, '#ece9df', 0.5); brush('JEDEN WŁAŚCICIEL', w / 2, 88, 34, '#ece9df', 0.1) })
  on('glyphs', (_, h) => { g.strokeStyle = '#22343a'; g.fillStyle = '#22343a'; g.lineWidth = 7; for (let k = 0; k < 6; k++) { const x = 38 + k * 63, y = h / 2, a = r() * 6, q = 17 + r() * 7; g.beginPath(); g.arc(x, y, q, a, a + 2.4 + r() * 2.4); g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 33, y + Math.sin(a) * 33); g.stroke(); g.beginPath(); g.arc(x + Math.cos(a + 3) * 30, y + Math.sin(a + 3) * 30, 6, 0, 7); g.fill() } })
  // Ciuchex: the logo, its soda on the walls, a can, and what is written on boxes in the vans
  const chrome = (s: string, x: number, y: number, px: number, red = px * 0.13) => {
    g.font = `${px}px "Anton", Impact, sans-serif`; const q = g.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45)
    for (const [k, col] of [[0, '#ffffff'], [0.38, '#d3d8df'], [0.5, '#5d6570'], [0.56, '#f2f5f8'], [0.8, '#aab2bc'], [1, '#e8ecf0']] as const) q.addColorStop(k, col)
    g.lineWidth = red * 1.6; g.strokeStyle = '#2a0608'; g.strokeText(s, x, y); g.lineWidth = red; g.strokeStyle = '#d4141c'; g.strokeText(s, x, y); g.fillStyle = q; g.fillText(s, x, y); g.lineWidth = Math.max(1.5, px * 0.012); g.strokeStyle = '#3a3f47'; g.strokeText(s, x, y)
  }
  const logo = (w: number, h: number) => {
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#2f6fd6'); q.addColorStop(1, '#173e94'); g.fillStyle = q; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, h * 0.12); g.fill(); g.strokeStyle = '#9cc4ff'; g.lineWidth = h * 0.02; g.beginPath(); g.roundRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1, h * 0.09); g.stroke()
    chrome('ciuchex', w / 2, h * 0.43, h * 0.6); g.fillStyle = '#0c2a12'; text('odzież niechciana', w / 2 + 3, h * 0.83 + 3, h * 0.16, 'Barlow Condensed'); g.fillStyle = '#46d13c'; text('odzież niechciana', w / 2, h * 0.83, h * 0.16, 'Barlow Condensed')
  }
  const slice = (x: number, y: number, R: number, peel: string, flesh: string) => { g.fillStyle = peel; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.fillStyle = '#fbf6d8'; g.beginPath(); g.arc(x, y, R * 0.88, 0, 7); g.fill(); for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; g.fillStyle = flesh; g.beginPath(); g.moveTo(x + Math.cos(a + 0.06) * R * 0.1, y + Math.sin(a + 0.06) * R * 0.1); g.arc(x, y, R * 0.8, a + 0.07, a + Math.PI * 2 / 9 - 0.07); g.closePath(); g.fill() } }
  const tin = (x: number, y: number, w: number, h: number) => {
    const q = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); for (const [k, col] of [[0, '#a8860a'], [0.18, '#f4d21c'], [0.32, '#fff7b0'], [0.45, '#f6da2a'], [0.85, '#c9a10e'], [1, '#7d6206']] as const) q.addColorStop(k, col)
    g.fillStyle = q; g.fillRect(x - w / 2, y - h / 2, w, h); g.fillStyle = '#c9ccd1'; g.beginPath(); g.ellipse(x, y - h / 2, w / 2, w * 0.1, 0, 0, 7); g.fill(); g.fillStyle = '#8d9198'; g.beginPath(); g.ellipse(x, y - h / 2, w * 0.4, w * 0.07, 0, 0, 7); g.fill(); g.fillStyle = q; g.beginPath(); g.ellipse(x, y + h / 2, w / 2, w * 0.1, 0, 0, Math.PI); g.fill()
    g.fillStyle = '#1c4fb0'; g.fillRect(x - w / 2, y - h * 0.3, w, h * 0.2); chrome('ciuchex', x, y - h * 0.2, w * 0.27); g.fillStyle = '#1a3d10'; text('SODA', x, y + h * 0.02, w * 0.33); slice(x - w * 0.14, y + h * 0.26, w * 0.16, '#f1c40f', '#ffe45c'); slice(x + w * 0.16, y + h * 0.29, w * 0.14, '#3e9b1f', '#9be05a')
    g.fillStyle = '#d4141c'; text('MOCNY GAZ', x, y + h * 0.44, w * 0.13, 'Barlow Condensed')
  }
  on('ciuchex', logo)
  // grandma's jar: cherries, a checked cloth, a label by hand
  on('kompot', (w, h) => {
    g.clearRect(0, 0, w, h); const x = w * 0.13, y = h * 0.2, W2 = w * 0.74, H2 = h * 0.74; const q = g.createLinearGradient(x, 0, x + W2, 0); q.addColorStop(0, '#5e0f1c'); q.addColorStop(0.3, '#c22a3c'); q.addColorStop(0.62, '#a01a2c'); q.addColorStop(1, '#4a0a16'); g.fillStyle = q; g.beginPath(); g.roundRect(x, y, W2, H2, 26); g.fill()
    for (let k = 0; k < 13; k++) { const a = x + 24 + (k * 47) % (W2 - 48), b = y + H2 - 22 - Math.floor(k / 4) * 24 - 8 * (k % 2); g.fillStyle = '#4d0713'; g.beginPath(); g.arc(a, b, 15, 0, 7); g.fill(); g.fillStyle = 'rgba(255,170,180,0.55)'; g.beginPath(); g.arc(a - 5, b - 5, 4, 0, 7); g.fill() }
    g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(x + 12, y + 18, 9, H2 - 40); g.fillStyle = '#f6f1df'; g.save(); g.translate(w / 2, y + H2 * 0.42); g.rotate(-0.05); g.fillRect(-W2 * 0.40, -32, W2 * 0.80, 64); g.fillStyle = '#20306e'; text('kompot', 0, 0, 52, 'Caveat'); g.restore()
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#d32d36' : '#f7f1ea'; g.fillRect(w * 0.06 + i * w * 0.098, h * 0.045 + j * h * 0.042, w * 0.1, h * 0.044) } g.fillStyle = '#8a6a3c'; g.fillRect(w * 0.1, h * 0.198, w * 0.8, 7)
  })
  for (const [n, a, b, col] of [['school', 'WŁASNOŚĆ SZKOŁY', 'DYSKOTEKA', '#e9e2cc'], ['gas', 'NIE DOTYKAĆ', 'GAZOWNIA', '#f2c22b'], ['meteo', 'INSTYTUT', 'POGODY', '#dfe6ea'], ['zero', 'CIUCHEX', '0,0%', '#ffd21f']] as const) on(n, (w, h) => { board(w, h, col); g.fillStyle = INK; text(a, w / 2, h * (n === 'zero' ? 0.19 : 0.30), n === 'zero' ? 27 : 32, 'Barlow Condensed'); text(b, w / 2, h * 0.68, n === 'zero' ? 58 : 44, 'Anton', w - 30) })
  on('weather', (w, h) => { g.clearRect(0, 0, w, h); brush('BALON POGODOWY', w / 2, h / 2, 118, '#1a1a1c', 0.55) })
  on('soda', (w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#fff04a'); q.addColorStop(0.6, '#ffd21f'); q.addColorStop(1, '#8fd33a'); g.fillStyle = q; g.fillRect(0, 0, w, h)
    g.fillStyle = 'rgba(255,255,255,0.35)'; for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; g.beginPath(); g.moveTo(w * 0.5, h * 0.5); g.arc(w * 0.5, h * 0.5, h, a, a + 0.14); g.fill() }
    g.save(); g.translate(0, 8); logo(w, 230); g.restore(); g.fillStyle = '#1a3d10'; text('SODA', w * 0.5, 300, 120)
    slice(w * 0.2, h * 0.56, 105, '#f1c40f', '#ffe45c'); slice(w * 0.8, h * 0.62, 90, '#3e9b1f', '#9be05a'); tin(w * 0.5, h * 0.58, 230, 380)
    g.save(); g.translate(w * 0.82, h * 0.39); g.rotate(0.25); g.fillStyle = '#d4141c'; g.beginPath(); for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, r = k % 2 ? 62 : 84; g.lineTo(Math.cos(a) * r, Math.sin(a) * r) } g.fill(); g.fillStyle = '#fff'; text('MOCNY', 0, -14, 30); text('GAZ', 0, 20, 34); g.restore()
    g.fillStyle = '#d4141c'; text('TAK KWAŚNE, ŻE BOLI.', w / 2 + 4, h * 0.875 + 4, 78, 'Anton', w - 50); g.fillStyle = '#fff'; text('TAK KWAŚNE, ŻE BOLI.', w / 2, h * 0.875, 78, 'Anton', w - 50)
    g.fillStyle = '#1a3d10'; text('Zatwierdził Prezes.', w / 2, h * 0.95, 32, 'Barlow Condensed')
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '90,70,40'},${0.05 + 0.12 * r()})`; g.fillRect(r() * w, r() * h, 1 + 5 * r(), 1 + 5 * r()) }   // paint that has seen a few winters
  })
  on('can', (w, h) => { g.clearRect(0, 0, w, h); tin(w / 2, h / 2, w * 0.98, h * 0.84) })
  for (const [n, a, b] of [['skinder', 'SKINDER', 'TV + VIDEO'], ['price', 'KOSZULKA 9,99', 'SODA 1,99']] as const) on(n, (w, h) => { g.fillStyle = '#b8935f'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(80,50,20,0.25)'; g.fillRect(0, h * 0.46, w, 5); brush(a, w / 2, h * 0.36, n === 'price' ? 54 : 74, INK, 0.1); g.fillStyle = n === 'price' ? RED : INK; text(b, w / 2, h * 0.78, n === 'price' ? 62 : 36, n === 'price' ? hand : 'Barlow Condensed') })
  on('vplate', (w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = INK; text('FZG PREZ1', w / 2, h / 2 + 4, 88, 'Barlow Condensed', w - 40) })
  on('rear', (w, h) => { g.fillStyle = '#173e94'; g.fillRect(0, 0, w, h); chrome('ciuchex', w * 0.27, h * 0.5, h * 0.62); g.fillStyle = '#fff'; g.textAlign = 'left'; text('KURIER EXPRESS 24h', w * 0.52, h * 0.32, h * 0.24, 'Barlow Condensed'); g.fillStyle = '#ffd21f'; text('tel. 0-800 PREZES', w * 0.52, h * 0.7, h * 0.24, 'Barlow Condensed') })
  // Tomaszowo 2: the arch, the banner, the site board, a poster with a face and no name, the skip and a painted 3
  const gold = (s: string, x: number, y: number, px: number, font = 'Anton') => {
    g.font = `${font === 'Anton' ? '' : '600 '}${px}px "${font}", Impact, sans-serif`; const q = g.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45)
    for (const [k, col] of [[0, '#fff3b8'], [0.4, '#e8b93a'], [0.55, '#8a5a12'], [0.7, '#f5d36a'], [1, '#b47e1c']] as const) q.addColorStop(k, col)
    g.lineWidth = px * 0.08; g.strokeStyle = '#2a1a04'; g.strokeText(s, x, y); g.fillStyle = q; g.fillText(s, x, y)
  }
  on('t2', (w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#16233f'); q.addColorStop(1, '#0a1226'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9a83a'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20)
    gold('TOMASZOWO', w * 0.42, h * 0.52, 128); g.fillStyle = '#d9a83a'; g.beginPath(); g.arc(w * 0.84, h * 0.5, 66, 0, 7); g.fill(); g.fillStyle = '#0a1226'; text('2', w * 0.84, h * 0.53, 112)
    g.fillStyle = '#d9a83a'; for (const x of [w * 0.06, w * 0.95]) text('★', x, h * 0.5, 54, 'Barlow Condensed')
  })
  on('etap', (w, h) => {
    g.fillStyle = '#f1efe8'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8191f'; g.fillRect(0, 0, w, 22); g.fillRect(0, h - 22, w, 22)
    g.fillStyle = '#c8191f'; text('ETAP WERYFIKACJI', w * 0.42, h * 0.52, 96); g.fillStyle = INK; g.beginPath(); g.arc(w * 0.88, h * 0.5, 58, 0, 7); g.fill(); gold('III', w * 0.88, h * 0.53, 72)
  })
  on('site', (w, h) => {
    g.fillStyle = '#f4f3ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d4fa8'; g.fillRect(0, 0, w, 64); g.fillStyle = '#fff'; text('TEREN BUDOWY', w / 2, 34, 44, 'Barlow Condensed')
    g.textAlign = 'left'; g.fillStyle = INK; text('TOMASZOWO 2 · DZIAŁKA 3', 24, 98, 38); text('WILLA Z 3 BASENAMI', 24, 146, 40)
    text('Inwestor:', 24, 200, 34, 'Barlow Condensed'); g.fillRect(160, 184, 300, 32); text('Etap:', 24, 244, 34, 'Barlow Condensed'); text('III z III', 160, 244, 34, 'Barlow Condensed')
    text('Zgoda:', 24, 288, 34, 'Barlow Condensed'); g.fillStyle = RED; text('etap weryfikacji', 160, 288, 34, 'Barlow Condensed'); g.fillStyle = INK; g.textAlign = 'center'; text('Osoby nieupoważnione zostaną zweryfikowane.', w / 2, 326, 26, 'Barlow Condensed')
  })
  on('vote', (w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#3a86d8'); q.addColorStop(1, '#bfe0ff'); g.fillStyle = q; g.fillRect(0, 0, w, h)
    const cx = w / 2; g.fillStyle = '#20232b'; g.beginPath(); g.moveTo(cx - 120, h); g.lineTo(cx - 105, 232); g.quadraticCurveTo(cx, 206, cx + 105, 232); g.lineTo(cx + 120, h); g.fill()   // the suit
    g.fillStyle = '#f4f4f4'; g.beginPath(); g.moveTo(cx - 30, 222); g.lineTo(cx, 268); g.lineTo(cx + 30, 222); g.fill(); g.fillStyle = '#c8191f'; g.beginPath(); g.moveTo(cx - 9, 232); g.lineTo(cx + 9, 232); g.lineTo(cx + 13, 290); g.lineTo(cx, 300); g.lineTo(cx - 13, 290); g.fill()
    g.fillStyle = '#e3b394'; g.fillRect(cx - 24, 176, 48, 50); g.beginPath(); g.moveTo(cx - 54, 110); g.quadraticCurveTo(cx - 58, 196, cx, 206); g.quadraticCurveTo(cx + 58, 196, cx + 54, 110); g.quadraticCurveTo(cx, 60, cx - 54, 110); g.fill()   // a square jaw
    g.fillStyle = '#2a1c14'; g.beginPath(); g.moveTo(cx - 58, 122); g.quadraticCurveTo(cx - 66, 52, cx - 4, 44); g.quadraticCurveTo(cx + 64, 34, cx + 62, 96); g.quadraticCurveTo(cx + 40, 70, cx - 20, 84); g.quadraticCurveTo(cx - 44, 92, cx - 58, 122); g.fill()   // the quiff
    g.fillStyle = '#2a1c14'; for (const s of [-1, 1]) { g.fillRect(cx + s * 26 - 14, 116, 28, 6); g.fillStyle = '#20232b'; g.beginPath(); g.ellipse(cx + s * 25, 132, 6, 4, 0, 0, 7); g.fill(); g.fillStyle = '#2a1c14' }
    g.strokeStyle = '#a77a60'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, 136); g.lineTo(cx - 6, 160); g.lineTo(cx + 3, 162); g.stroke()
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx - 26, 176); g.quadraticCurveTo(cx, 196, cx + 26, 176); g.closePath(); g.fill(); g.strokeStyle = '#7a3c30'; g.lineWidth = 2; g.stroke()   // the smile
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx + 46, 70); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.lineTo(cx + 46 + Math.cos(a) * (k % 2 ? 4 : 12), 70 + Math.sin(a) * (k % 2 ? 4 : 12)) } g.fill()   // the shine on the hair
    g.fillStyle = '#c8191f'; g.fillRect(0, h - 74, w, 74); g.fillStyle = '#fff'; text('3× WIĘCEJ', w / 2, h - 36, 56); g.fillStyle = '#0d2a5c'; text('LISTA NR 3', w / 2, 24, 30, 'Barlow Condensed')
  })
  on('skip', (w, h) => { g.fillStyle = '#e9c22a'; g.fillRect(0, 0, w, h); g.fillStyle = INK; text('GRUZ · REMONT SZKÓŁ', w / 2, 42, 50, 'Barlow Condensed'); text('ŻAGAŃ · ETAP III', w / 2, 92, 40, 'Barlow Condensed') })
  on('mesh', (w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#9ea3a8'; g.lineWidth = 3; for (let k = 2; k < w; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, h); g.stroke() } for (let k = 2; k < h; k += 32) { g.beginPath(); g.moveTo(0, k); g.lineTo(w, k); g.stroke() } g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8) })
  on('tani', (w, h) => { g.fillStyle = '#efe6c8'; g.fillRect(0, 0, w, h); g.fillStyle = '#a81f1c'; g.fillRect(0, 0, w, 9); g.fillRect(0, h - 9, w, 9); text('BROWAR TANI', w / 2, 46, 58); g.fillStyle = '#1f4a30'; text('PIWO DOBRE, BO TANIE', w / 2, 82, 21, 'Barlow Condensed') })
  on('people', (w, h) => { g.fillStyle = '#f4f0e2'; g.fillRect(0, 0, w, h); brush('DLA LUDZI', w / 2, h / 2 + 4, 78, '#a81f1c', 0.2) })
  on('three', (w, h) => { g.clearRect(0, 0, w, h); brush('3', w / 2, h / 2 + 6, 220, '#c8191f', 1) })
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
