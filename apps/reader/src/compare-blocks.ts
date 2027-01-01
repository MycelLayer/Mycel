type BlockEntry = {
  readonly block: { readonly block_id: string }
}

export type AlignedBlock<L extends BlockEntry, R extends BlockEntry> =
  | { left: L, right: R | null }
  | { left: null, right: R }

type Match = {
  leftIndex: number
  rightIndex: number
  previous: Match | null
}

/**
 * Align two ordered Reader block lists from the same document by stable IDs.
 *
 * A longest increasing chain of matching right-side positions maximizes the
 * number of pairs without reordering either input. For competing chains of the
 * same length, keep the smaller ending right index; when that index is equal,
 * keep the earlier chain found in left-to-right traversal. Emit left-only
 * entries before right-only entries within each gap.
 *
 * Reader rejects duplicate IDs within a passage, so there are at most
 * min(left.length, right.length) match candidates in normal use. Scanning
 * candidates costs O((left.length + right.length) log(max(2, right.length)))
 * time and linear space for those unique IDs. Descending right-index traversal
 * also handles repeated IDs without ever matching one input entry twice.
 */
export function alignBlocks<L extends BlockEntry, R extends BlockEntry>(
  left: readonly L[],
  right: readonly R[],
): AlignedBlock<L, R>[] {
  const positions = new Map<string, number[]>()
  for (let j = 0; j < right.length; j++) {
    const id = right[j].block.block_id
    const indices = positions.get(id)
    if (indices) indices.push(j)
    else positions.set(id, [j])
  }

  // tails[k] retains the chain of length k + 1 with the smallest right end.
  const tails: Match[] = []
  for (let i = 0; i < left.length; i++) {
    const candidates = positions.get(left[i].block.block_id)
    if (!candidates) continue
    for (let k = candidates.length - 1; k >= 0; k--) {
      const j = candidates[k]
      let low = 0
      let high = tails.length
      while (low < high) {
        const mid = low + Math.floor((high - low) / 2)
        if (tails[mid].rightIndex < j) low = mid + 1
        else high = mid
      }
      // Keep an earlier chain ending at the same right position.
      if (tails[low]?.rightIndex === j) continue
      tails[low] = {
        leftIndex: i,
        rightIndex: j,
        previous: low === 0 ? null : tails[low - 1],
      }
    }
  }

  const chain: Match[] = []
  for (let match: Match | null = tails.at(-1) ?? null; match; match = match.previous) {
    chain.push(match)
  }
  chain.reverse()

  const rows: AlignedBlock<L, R>[] = []
  let i = 0
  let j = 0
  for (const match of chain) {
    while (i < match.leftIndex) rows.push({ left: left[i++], right: null })
    while (j < match.rightIndex) rows.push({ left: null, right: right[j++] })
    rows.push({ left: left[i++], right: right[j++] })
  }
  while (i < left.length) rows.push({ left: left[i++], right: null })
  while (j < right.length) rows.push({ left: null, right: right[j++] })
  return rows
}
