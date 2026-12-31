// Keep resource paths separate from the four opaque IDs in a Reader fragment.
export function fixedRoute(...ids: [string, string, string, string]) {
  return '#/read/' + ids.map(encodeURIComponent).join('/')
}

export function atLine(route: string, line: number) {
  return line ? route + '?line=' + line : route
}

export function splitLocation(fragment: string) {
  const [hash, locator, ...extra] = fragment.split('?')
  if (locator === undefined) return { hash, line: 0 }
  if (!hash.startsWith('#/read/') || extra.length || !/^line=[1-9]\d*$/.test(locator)) return
  const line = Number(locator.slice(5))
  if (Number.isSafeInteger(line)) return { hash, line }
}

// Only import the fragment. Never navigate to or fetch the pasted address.
export function pastedRoute(input: string) {
  const value = input.trim()
  if (/\s/.test(value)) return
  try {
    const fragment = value.startsWith('#') ? value :
      /^(https?|file):\/\//i.test(value) ? new URL(value).hash : ''
    const parsed = splitLocation(fragment)
    if (!parsed || !parsed.hash.startsWith('#/read/')) return
    const ids = parsed.hash.slice('#/read/'.length).split('/').map(decodeURIComponent)
    if (ids.length !== 4 || ids.some(id => !id)) return
    return atLine(fixedRoute(ids[0], ids[1], ids[2], ids[3]), parsed.line)
  } catch {
    return undefined
  }
}

export function shareText(fragment: string, page: URL) {
  if (page.protocol !== 'https:' && page.protocol !== 'http:') return fragment
  return page.origin + page.pathname + fragment
}
