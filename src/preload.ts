/** Built into the page head: the world starts to download while the game code is still on its way. Phones get nothing: they are only told the game needs a keyboard (see `landing.ts`). */
export const firstFiles = (manifest: { files: Record<string, number> }) => [...['manifest.json', ...Object.keys(manifest.files)].map(f => 'world/' + f), ...['people.json', 'domel.bin.gz', 'domel.webp'].map(f => 'people/' + f)]

/** The same requests the loader makes later with `fetch`, so the browser hands it these instead of asking twice. */
export const preloadScript = (files: string[]) =>
  `<script>if(!matchMedia('(hover: none) and (pointer: coarse)').matches)for(const f of ${JSON.stringify(files)}){const l=document.createElement('link');l.rel='preload';l.as='fetch';l.crossOrigin='anonymous';l.href=f;document.head.append(l)}</script>`
