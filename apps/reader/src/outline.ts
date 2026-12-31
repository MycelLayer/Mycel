// Offsets address the unchanged string. A line number is meaningful only within a pinned block.
export type Stop = { line: number, offset: number, level: number, title: string }

export function outline(text: string, sourceId: string): Stop[] {
  const stops: Stop[] = []
  let offset = 0
  let fence = ''
  for (const [index, raw] of text.split('\n').entries()) {
    const line = index + 1
    const start = offset
    offset += raw.length + 1
    const value = raw.replace(/\r$/, '')
    if (sourceId !== 'git') {
      if (!value.trim()) continue
      const label = sourceId === 'ddj-mawangdui-a' ? `第 ${92 + line} 行` : `第 ${line} 段`
      const preview = [...value].slice(0, 12).join('')
      stops.push({ line, offset: start, level: 2, title: `${label} · ${preview}${preview === value ? '' : '…'}` })
      continue
    }
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(value)
    if (fence) {
      if (marker && marker[1].startsWith(fence) && !marker[2].trim()) fence = ''
      continue
    }
    if (marker) {
      fence = marker[1]
      continue
    }
    const heading = /^ {0,3}(#{2,6})[ \t]+(.+?)\s*$/.exec(value)
    if (heading) {
      stops.push({ line, offset: start, level: heading[1].length, title: heading[2] })
    }
  }
  return stops
}
