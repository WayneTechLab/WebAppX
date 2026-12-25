import { useEffect, useState } from 'react'
import url from './english-2025.gz?url'
import type { Lexicon } from './lexicon'

// Vite emits a content-addressed local asset. Keep one shared copy for this
// document, even if the user closes Help while switching into offline mode.
let pending: Promise<Lexicon> | undefined
async function readLexicon(): Promise<Lexicon> {
  const response = await fetch(url, { mode: 'same-origin', credentials: 'omit', redirect: 'error' })
  if (!response.ok || !response.body) throw new Error('Missing dictionary')
  // Vite may serve a .gz file with Content-Encoding, so a browser can
  // already have decoded it. Other static servers send the raw archive.
  const file = await response.blob()
  const prefix = new Uint8Array(await file.slice(0, 2).arrayBuffer())
  const body = prefix[0] === 31 && prefix[1] === 139 ? file.stream().pipeThrough(new DecompressionStream('gzip')) : file
  const data = await new Response(body).json()
  if (!data.terms || !Array.isArray(data.senses) || data.senses.length !== 107519) throw new Error('Invalid dictionary')
  return data
}

export function useLexicon() {
  const [dictionary, setDictionary] = useState<Lexicon | null>()
  useEffect(() => {
    let active = true
    const load = () => {
      pending ??= readLexicon().catch(error => {
        pending = undefined
        throw error
      })
      pending.then(value => { if (active) setDictionary(value) }, () => { if (active) setDictionary(null) })
    }
    load()
    window.addEventListener('online', load)
    return () => {
      active = false
      window.removeEventListener('online', load)
    }
  }, [])
  return dictionary
}
