/** The village's sign sheet plus a few invented stickers drawn into its empty cells. 4 x 4 cells of 256 px. */
import * as THREE from 'three'

export const DECAL = { shirt: [0, 3], plate: [1, 3], drink: [2, 3], star: [3, 3], cross: [3, 2] } as const
const N = 1024, C = 256

export async function signSheet(signs: ImageBitmap) {
  await Promise.all(['Anton', 'Barlow Condensed'].map(f => document.fonts.load(`40px "${f}"`, 'ÓŻ').catch(() => [])))
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!
  g.drawImage(signs, 0, 0, N, N); g.setTransform(1, 0, 0, -1, 0, N)   // the sheet is stored bottom row first
  const cell = ([x, y]: readonly [number, number], draw: () => void) => { g.save(); g.translate(x * C, y * C); g.beginPath(); g.rect(0, 0, C, C); g.clip(); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(); g.restore() }
  const text = (s: string, x: number, y: number, px: number, max: number, font = 'Anton') => { g.font = `${px}px "${font}", Impact, sans-serif`; g.fillText(s, x, y, max) }
  const star = (x: number, y: number, r: number) => { g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, q = k % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) } g.closePath(); g.fill() }

  cell(DECAL.shirt, () => { g.fillStyle = '#1d2a4a'; text('TOMASZOWO', 128, 84, 64, 240); g.fillStyle = '#d8432a'; text('CALIFORNIA', 128, 150, 46, 236); star(128, 212, 30); star(60, 212, 18); star(196, 212, 18) })
  cell(DECAL.plate, () => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 60, C, 136); g.strokeStyle = '#15161a'; g.lineWidth = 6; g.strokeRect(6, 66, 244, 124); g.fillStyle = '#1f4fae'; g.fillRect(9, 69, 30, 118); g.fillStyle = '#15161a'; text('FZG DOMEL', 146, 130, 74, 198, 'Barlow Condensed') })
  cell(DECAL.drink, () => { g.fillStyle = '#121316'; text('BÓBR', 128, 120, 128, 236); g.fillRect(16, 186, 224, 6); text('ENERGIA 3000', 128, 218, 38, 224) })
  cell(DECAL.star, () => { g.fillStyle = '#f1ead8'; star(128, 136, 118) })
  cell(DECAL.cross, () => { g.fillStyle = '#b5a68e'; text('JEZU UFAM TOBIE', 128, 128, 34, 250, 'Barlow Condensed') })
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
