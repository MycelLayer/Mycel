import type { QuoteRange } from './quote-ranges.ts'

/**
 * Convert a selection in one unchanged, whole-block text node from UTF-16
 * offsets into an ascending, half-open Unicode scalar QuoteRange (Reader API §5).
 * Throw RangeError rather than rounding a boundary or changing source text.
 */
export function quoteRangeFromOffsets(
  block_id: string,
  content: string,
  anchor: number,
  focus: number,
): QuoteRange {
  if (!block_id) throw new RangeError('Missing block ID')
  if (!Number.isInteger(anchor) || !Number.isInteger(focus) ||
      anchor < 0 || focus < 0 || anchor > content.length || focus > content.length ||
      anchor === focus) {
    throw new RangeError('Invalid selection bounds')
  }

  const first = Math.min(anchor, focus)
  const last = Math.max(anchor, focus)
  let codeUnits = 0
  let scalarCount = 0
  let start: number | undefined
  let end: number | undefined

  // Iterate the entire original block: even an unpaired surrogate outside the
  // selection invalidates its scalar text. Only exact scalar boundaries match.
  for (const scalar of content) {
    if (/\p{Surrogate}/u.test(scalar)) throw new RangeError('Unpaired surrogate in block')
    if (codeUnits === first) start = scalarCount
    if (codeUnits === last) end = scalarCount
    codeUnits += scalar.length
    scalarCount++
  }
  if (codeUnits === last) end = scalarCount
  if (start === undefined || end === undefined) {
    throw new RangeError('Selection splits a surrogate pair')
  }

  return { block_id, start, end }
}
