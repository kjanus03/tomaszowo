/** The worker that melts the animals. */
import { hide } from './animals'

const me = self as unknown as { onmessage: (e: MessageEvent) => void; postMessage(m: unknown, move: Transferable[]): void }
me.onmessage = e => { const h = hide(e.data); me.postMessage({ kind: e.data, h }, [h.position.buffer, h.normal.buffer, h.color.buffer, h.held.buffer, h.index.buffer]) }
