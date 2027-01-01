// A comparison contains two independently pinned Reader passages.
export type Passage = [string, string, string, string]
export type CompareMode = 'split' | 'inline'
export type ComparePunctuation = 'keep' | 'ignore'

export interface CompareRoute {
  left: Passage
  right: Passage
  mode: CompareMode
  punct: ComparePunctuation
}

const prefix = '#/compare/'

function isPassage(value: unknown): value is Passage {
  return Array.isArray(value) && value.length === 4
    && Array.from(value).every(id => typeof id === 'string' && id.length > 0)
}

function isMode(value: string): value is CompareMode {
  return value === 'split' || value === 'inline'
}

function isPunct(value: string): value is ComparePunctuation {
  return value === 'keep' || value === 'ignore'
}

// Parse the fragment only, without navigation, fetch or ID interpretation.
export function parseCompareRoute(fragment: string): CompareRoute | undefined {
  if (!fragment.startsWith(prefix) || /\s/.test(fragment)) return
  const [route, query, ...extra] = fragment.split('?')
  if (extra.length) return
  try {
    const ids = route.slice(prefix.length).split('/').map(decodeURIComponent)
    if (ids.length !== 8) return
    const left = ids.slice(0, 4)
    const right = ids.slice(4)
    if (!isPassage(left) || !isPassage(right)) return
    // An unescaped lone surrogate cannot be re-encoded, even when decoding
    // succeeded. Reject such input rather than returning an unusable route.
    ids.forEach(id => encodeURIComponent(id))

    let mode: CompareMode | undefined
    let punct: ComparePunctuation | undefined
    if (query) {
      for (const field of query.split('&')) {
        const [rawKey, rawValue, ...rest] = field.split('=')
        if (rawValue === undefined || rest.length) return
        const key = decodeURIComponent(rawKey)
        const value = decodeURIComponent(rawValue)
        if (key === 'mode') {
          if (!isMode(value) || (mode !== undefined && mode !== value)) return
          mode = value
        } else if (key === 'punct') {
          if (!isPunct(value) || (punct !== undefined && punct !== value)) return
          punct = value
        } else {
          return
        }
      }
    }
    return { left, right, mode: mode ?? 'split', punct: punct ?? 'keep' }
  } catch {
    return undefined
  }
}

// Canonical encoding keeps the two ID tuples in order and writes both settings.
export function formatCompareRoute(value: CompareRoute): string {
  if (!isPassage(value.left) || !isPassage(value.right)
    || !isMode(value.mode) || !isPunct(value.punct)) {
    throw new TypeError('Invalid comparison route')
  }
  return prefix + [...value.left, ...value.right].map(encodeURIComponent).join('/')
    + '?mode=' + value.mode + '&punct=' + value.punct
}
