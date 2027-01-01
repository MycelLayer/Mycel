interface Block {
  readonly block_id: string
  readonly content: string
  readonly children: readonly Block[]
}

interface View {
  readonly doc_id: string
  readonly revision_id: string
  readonly blocks: readonly Block[]
}

export interface QuoteRange {
  readonly block_id: string
  readonly start: number
  readonly end: number
}

/**
 * Reconstruct a pinned selection from a Reader view (Reader API §5).
 * Each range selects [start, end) Unicode scalars in one block, in preorder.
 * Return the document and revision IDs, copied ranges and LF-joined slices.
 * Throw RangeError on an invalid selection or ambiguous block identity.
 */
export function reconstructQuote(view: View, ranges: readonly QuoteRange[]) {
  if (!view.doc_id || !view.revision_id) throw new RangeError('Missing document or revision ID')
  if (!ranges.length) throw new RangeError('Empty selection')
  const pending = [...view.blocks].reverse()
  const seen = new Set<string>()
  const slices: string[] = []

  // Match only the next requested block. Visit the entire view so a duplicate
  // after the last selected block cannot make an apparently valid pin ambiguous.
  while (pending.length) {
    const block = pending.pop()!
    if (!block.block_id || seen.has(block.block_id)) throw new RangeError('Missing or duplicate block ID')
    seen.add(block.block_id)
    for (let i = block.children.length - 1; i >= 0; i--) pending.push(block.children[i])

    const range = ranges[slices.length]
    if (!range || range.block_id !== block.block_id) continue
    const { start, end } = range
    if (/\p{Surrogate}/u.test(block.content)) throw new RangeError('Unpaired surrogate in block')
    const scalars = Array.from(block.content)
    if (!Number.isInteger(start) || !Number.isInteger(end) ||
        start < 0 || start >= end || end > scalars.length) {
      throw new RangeError('Invalid quote bounds')
    }
    slices.push(scalars.slice(start, end).join(''))
  }
  if (slices.length !== ranges.length) throw new RangeError('Missing, repeated or out-of-order block')

  return {
    doc_id: view.doc_id,
    revision_id: view.revision_id,
    ranges: ranges.map(({ block_id, start, end }) => ({ block_id, start, end })),
    quote: slices.join('\n'),
  }
}
