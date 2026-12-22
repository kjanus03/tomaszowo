import type { Chunk, Lamp, LooseItem, Manifest, MapData } from './frame'
import { GRID, World } from './world'

export class LoadError extends Error { constructor(readonly file: string) { super(`Nie udało się wczytać: ${file}`) } }
export interface MeshData { position: Float32Array; normal: Int8Array; uv: Float32Array; color: Uint8Array; info: Float32Array; index: Uint32Array; chunks: Chunk[] }
/** species: 0 broadleaf, 1 pine, 2 birch, 3 spruce */
export interface Tree { x: number; y: number; z: number; h: number; r: number; base: number; species: number }
export interface WorldData {
  base: string
  manifest: Manifest
  world: World
  far: Float32Array
  splat: Uint8Array
  meshes: Record<string, MeshData>
  trees: Tree[]
  loose: LooseItem[]
  lamps: Lamp[]
  map: MapData
  images: Record<string, ImageBitmap>
}

const IMAGES = /\.(webp|png)$/
const FAR_CELLS = 300 * 300

/** Walks through an unpacked file array by array. */
class Reader {
  private at = 0
  constructor(private b: ArrayBuffer) {}
  f32(n: number) { const a = new Float32Array(this.b, this.at, n); this.at += n * 4; return a }
  u32() { return new Uint32Array(this.b, this.at) }
  u8(n: number) { const a = new Uint8Array(this.b, this.at, n); this.at += n; return a }
  i8(n: number) { const a = new Int8Array(this.b, this.at, n); this.at += n; return a }
}

export async function unpack(b: Uint8Array): Promise<ArrayBuffer> {
  // Some servers send .gz files already unpacked by the browser.
  if (b[0] !== 0x1f || b[1] !== 0x8b) return b.slice().buffer
  return new Response(new Blob([b as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}

function readMesh(b: ArrayBuffer, n: number, chunks: Chunk[]): MeshData {
  const r = new Reader(b)
  return { position: r.f32(n * 3), normal: r.i8(n * 4), uv: r.f32(n * 2), color: r.u8(n * 4), info: r.f32(n * 4), index: r.u32(), chunks }
}

export async function loadWorld(base: string, onProgress: (fraction: number) => void, fetchFn: typeof fetch = fetch): Promise<WorldData> {
  const named = async <T>(file: string, f: () => Promise<T>): Promise<T> => { try { return await f() } catch { throw new LoadError(file) } }
  const get = (file: string) => named(file, async () => { const r = await fetchFn(base + file); if (!r.ok) throw r.status; return r })
  const manifest = await named('manifest.json', async () => (await (await get('manifest.json')).json()) as Manifest)
  const total = Object.values(manifest.files).reduce((a, b) => a + b, 0)
  let done = 0, last = 0
  const tick = (n: number) => { done += n; const p = Math.min(0.99, done / total); if (p > last) onProgress(last = p) }

  const bytes = async (file: string) => {
    const r = await get(file)
    return named(file, async () => {
      if (!r.body) { const b = new Uint8Array(await r.arrayBuffer()); tick(b.length); return b }
      const parts: Uint8Array[] = [], reader = r.body.getReader()
      for (;;) { const { done: end, value } = await reader.read(); if (end) break; parts.push(value); tick(value.length) }
      const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let at = 0
      for (const p of parts) { out.set(p, at); at += p.length }
      return out
    })
  }
  const bin = async (file: string, size?: number) => { const raw = await bytes(file); return named(file, async () => { const b = await unpack(raw); if (size !== undefined && b.byteLength !== size) throw 'size'; return b }) }
  const json = async <T>(file: string) => { const raw = await bytes(file); return named(file, async () => JSON.parse(new TextDecoder().decode(raw)) as T) }
  const cells = GRID.rows * GRID.cols, nTrees = manifest.trees.near + manifest.trees.far, images: Record<string, ImageBitmap> = {}, meshes: Record<string, MeshData> = {}

  const [grid, splat, trees, loose, lamps, map] = await Promise.all([
    bin('grid.bin.gz', cells * 2 + (GRID.hRows * GRID.hCols + FAR_CELLS) * 4), bin('splat.bin.gz', 2400 * 1920 * 4), bin('trees.bin.gz', nTrees * 25),
    json<LooseItem[]>('loose.json'), json<Lamp[]>('lamps.json'), json<MapData>('map.json'),
    ...Object.entries(manifest.meshes).map(async ([n, m]) => { meshes[n] = await named(`${n}.bin.gz`, async () => readMesh(await bin(`${n}.bin.gz`), m.vertices, m.chunks)) }),
    ...Object.keys(manifest.files).filter(f => IMAGES.test(f)).map(async f => { const b = await bytes(f); images[f.split('.')[0]] = await named(f, () => createImageBitmap(new Blob([b as BlobPart]), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })) }),
  ])
  const g = new Reader(grid), mask = g.u8(cells), lift = g.u8(cells), t = new Reader(trees), tf = t.f32(nTrees * 6), ts = t.u8(nTrees)
  const world = new World(g.f32(GRID.hRows * GRID.hCols), mask, lift, manifest.ramps), far = g.f32(FAR_CELLS)
  onProgress(1)
  return {
    base, manifest, world, far, splat: new Uint8Array(splat), meshes, loose, lamps, map, images,
    trees: Array.from(ts, (species, i) => ({ x: tf[i * 6], y: tf[i * 6 + 1], z: tf[i * 6 + 2], h: tf[i * 6 + 3], r: tf[i * 6 + 4], base: tf[i * 6 + 5], species })),
  }
}
