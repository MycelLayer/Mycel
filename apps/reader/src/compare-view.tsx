import { alignBlocks } from './compare-blocks'
import type { CompareRoute } from './compare-links'
import { compareText } from './compare-text'
import type { Passage } from './data'

export interface CompareRequest {
  left: Passage['selected']
  right: Passage['selected']
  sameDocument: boolean
  punct: CompareRoute['punct']
}

function compare({ left, right, sameDocument, punct }: CompareRequest) {
  // Each pin selects one block. Block IDs are local to a document.
  const a = { block: left }, b = { block: right }
  const rows = sameDocument ? alignBlocks([a], [b]) : [{ left: a, right: null }, { left: null, right: b }]
  const pair = rows.find(row => row.left && row.right)
  const runs = pair?.left && pair.right
    ? compareText(pair.left.block.content, pair.right.block.content, punct) : undefined
  return { rows, runs }
}

export type CompareResult = ReturnType<typeof compare>

self.onmessage = ({ data }: MessageEvent<CompareRequest>) => self.postMessage(compare(data))
