import { readManifest, injectPlan, packProblem } from './pack-logic.js'
import { highlightFor } from './highlights.js'
const root = new URL('/beat-packs/', location.origin)
const urls = new Map()
let entries = []
const installed = {}
async function load(entry) {
  const url = new URL(entry.pack, root)
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) })
  if (!response.ok) throw Error(entry.id)
  const bytes = await response.arrayBuffer()
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(n => n.toString(16).padStart(2,'0')).join('')
  if (hash !== entry.sha256) throw Error('콘텐츠 해시 오류')
  const pack = JSON.parse(new TextDecoder().decode(bytes))
  if (packProblem(pack, entry)) throw Error('콘텐츠 형식 오류')
  for (const file of entry.files) urls.set('/beat/'+file.path, new URL(file.path, url).href)
  installed[entry.id] = { pack, sha256:hash }
}
try {
  const response = await fetch(new URL('manifest.json/', root), {cache:'no-cache',signal:AbortSignal.timeout(10000)})
  if (response.ok) entries = readManifest(await response.json(), '1.0.1')
  await Promise.allSettled(entries.map(load))
} catch {}
globalThis.__beatPacks = injectPlan(installed, entries)
globalThis.__beatPackUrl = path => urls.get(path) || null
const defaults = {"v3c4e":{"from":38.562,"len":12},"v3c4h":{"from":24.619,"len":12},"v3c4n":{"from":27.542,"len":12},"v3c4x":{"from":22.671,"len":12},"v3c5e":{"from":25.713,"len":12},"v3c5h":{"from":52.677,"len":12},"v3c5n":{"from":18.627,"len":12},"v3c5x":{"from":26.79,"len":12}}
globalThis.__beatHighlightOf = song => highlightFor(song, globalThis.__beatPacks, defaults)
const { recoveryRule } = await import('./recovery-v2.js')
globalThis.__beatWebRecovery = recoveryRule
await import('/assets/main-DfaG9o9T.js')
