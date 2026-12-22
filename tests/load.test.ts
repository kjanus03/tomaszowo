import { gzipSync } from 'node:zlib'
import { expect, test } from 'vitest'
import { LoadError, loadWorld } from '../src/load'
import { GRID } from '../src/world'

const f32 = (...a: number[]) => new Uint8Array(new Float32Array(a).buffer), cat = (...a: Uint8Array[]) => gzipSync(Buffer.concat(a))
const tri = cat(f32(0, 0, 0, 1, 0, 0, 0, 1, 0), new Uint8Array(new Int8Array([0, 0, 127, 0, 0, 0, 127, 0, 0, 0, 127, 0]).buffer), f32(0, 0, 1, 0, 0, 1), new Uint8Array(12).fill(200), f32(1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4), new Uint8Array(new Uint32Array([0, 1, 2]).buffer))
const cells = GRID.rows * GRID.cols
const files: Record<string, Uint8Array> = {
  'buildings.bin.gz': tri, 'street.bin.gz': tri, 'landmarks.bin.gz': tri,
  'grid.bin.gz': cat(new Uint8Array(cells).fill(2), new Uint8Array(cells), new Uint8Array(new Float32Array(GRID.hRows * GRID.hCols).fill(7).buffer), new Uint8Array(new Float32Array(90000).buffer)),
  'splat.bin.gz': cat(new Uint8Array(2400 * 1920 * 4)), 'trees.bin.gz': cat(f32(1, 2, 3, 20, 3, 0.4), new Uint8Array([2])),
  'loose.json': Buffer.from('[]'), 'lamps.json': Buffer.from('[]'), 'map.json': Buffer.from('{"roads":[],"buildings":[],"woods":[],"paved":[]}'),
}
const m = { vertices: 3, cut: 0, chunks: [{ start: 0, count: 3, center: [0, 0, 0], radius: 1 }] }
const manifest = { version: 1, credits: [], spawn: { x: 0, y: 0, heading: 0 }, points: [], ramps: [], meshes: { buildings: m, street: m, landmarks: m }, trees: { near: 1, far: 0 }, files: Object.fromEntries(Object.entries(files).map(([k, v]) => [k, v.length])) }
const fake = (missing?: string) => (async (url: string) => {
  const name = url.split('/').pop()!
  if (name === missing) return new Response('', { status: 404 })
  return new Response(name === 'manifest.json' ? JSON.stringify(manifest) : new Blob([files[name] as BlobPart]))
}) as unknown as typeof fetch

test('reads a mesh: positions, colours and indices', async () => {
  const d = await loadWorld('w/', () => {}, fake())
  expect([...d.meshes.street.position]).toEqual([0, 0, 0, 1, 0, 0, 0, 1, 0])
  expect(d.meshes.street.color[0]).toBe(200)
  expect([...d.meshes.street.info.slice(0, 4)]).toEqual([1, 2, 3, 4])
  expect([...d.meshes.street.index]).toEqual([0, 1, 2])
})

test('builds the world and the trees', async () => {
  const d = await loadWorld('w/', () => {}, fake())
  expect(d.world.ground(0, 0)).toBeCloseTo(7)
  expect(d.world.paved(0, 0)).toBe(true)
  expect(d.trees[0]).toMatchObject({ x: 1, y: 2, h: 20, species: 2 })
})

test('reports which file failed', async () => {
  const e = await loadWorld('w/', () => {}, fake('trees.bin.gz')).catch(e => e)
  expect(e).toBeInstanceOf(LoadError)
  expect(e.file).toBe('trees.bin.gz')
  expect(e.message).toBe('Nie udało się wczytać: trees.bin.gz')
})

test('a damaged file is reported by name too', async () => {
  const broken = (async (u: string) => u.endsWith('splat.bin.gz') ? new Response('not gzip') : fake()(u)) as typeof fetch
  expect((await loadWorld('w/', () => {}, broken).catch(e => e)).file).toBe('splat.bin.gz')
})

test('progress never falls and ends at 1', async () => {
  const seen: number[] = []
  await loadWorld('w/', p => seen.push(p), fake())
  expect(seen.at(-1)).toBe(1)
  expect(seen).toEqual([...seen].sort((a, b) => a - b))
  expect(seen.some(p => p > 0 && p < 1)).toBe(true)
})
