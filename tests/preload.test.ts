import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { firstFiles, preloadScript } from '../src/preload'

const manifest = JSON.parse(readFileSync('public/world/manifest.json', 'utf8'))
const run = (phone: boolean) => {
  document.head.querySelectorAll('link').forEach(l => l.remove()); const was = window.matchMedia
  window.matchMedia = ((q: string) => ({ matches: phone && q.includes('coarse') })) as typeof window.matchMedia
  try { new Function(preloadScript(firstFiles(manifest)).replace(/^<script>|<\/script>$/g, ''))() } finally { window.matchMedia = was }
  return [...document.head.querySelectorAll('link')]
}
test('the page asks for the manifest and every world file before the game code runs, as the loader will', () => {
  expect(firstFiles(manifest)).toEqual([...['manifest.json', ...Object.keys(manifest.files)].map(f => 'world/' + f), 'people/people.json', 'people/domel.bin.gz', 'people/domel.webp'])
  const links = run(false); expect(links.map(l => l.getAttribute('href'))).toEqual(firstFiles(manifest))
  for (const l of links) { expect(l.rel).toBe('preload'); expect(l.getAttribute('as')).toBe('fetch'); expect(l.getAttribute('crossorigin')).toBe('anonymous') }
})
test('a phone downloads nothing: it is only told that the game needs a keyboard', () => { expect(run(true)).toHaveLength(0) })
test('it is the same phone check as on the first screen', () => {
  const q = /matchMedia\('([^']+)'\)/; expect(readFileSync('src/landing.ts', 'utf8').match(q)![1]).toBe(preloadScript([]).match(q)![1])
})
