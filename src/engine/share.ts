import { LANGS, type Lang, type StudioDoc } from './types.ts'

function toBase64Url(json: string): string {
  const bytes = new TextEncoder().encode(json)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function fromBase64Url(value: string): string {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/')
  const pad = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4))
  const binary = atob(padded + pad)
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export function encodeDoc(doc: StudioDoc): string {
  return toBase64Url(JSON.stringify(doc))
}

export function decodeDoc(value: string): StudioDoc | null {
  try {
    const parsed = JSON.parse(fromBase64Url(value)) as StudioDoc
    if (!parsed || parsed.version !== 2 || !Array.isArray(parsed.nodes) || !Array.isArray(parsed.wires)) {
      return null
    }
    if (!LANGS.includes(parsed.lang)) return null
    return parsed
  } catch {
    return null
  }
}

export function readUrlState(search: string): { lang: Lang | null; doc: StudioDoc | null } {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
  const langParam = params.get('lang')
  const lang = LANGS.includes(langParam as Lang) ? (langParam as Lang) : null
  const packed = params.get('s')
  return { lang, doc: packed ? decodeDoc(packed) : null }
}

export function buildShareUrl(doc: StudioDoc, origin: string, pathname: string): string {
  const params = new URLSearchParams()
  params.set('lang', doc.lang)
  params.set('s', encodeDoc(doc))
  return `${origin}${pathname}?${params.toString()}`
}
