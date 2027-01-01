export interface HistoryNode {
  readonly revision_id: string
  readonly parents: readonly string[]
  readonly author: string | null
  readonly editor: string | null
  readonly claimed_at: string | null
  readonly observed_at: string | null
  readonly git_commit?: string | null
}

function seconds(value: string | null) {
  if (value === null) return null
  if (typeof value !== 'string' || !/^[0-9]+$/.test(value)) {
    throw new RangeError('Expected decimal Unix seconds or null')
  }
  return BigInt(value)
}

/**
 * Copy Reader API §3 nodes into ascending claimed-time order. Equal claims
 * keep export order, including unknown claims at the end. Observations never
 * stand in for claims. Keep the original decimal strings and parent order.
 * Reject duplicate revision IDs and malformed timestamps on either clock.
 */
export function historyRows(history: { readonly nodes: readonly HistoryNode[] }) {
  const seen = new Set<string>()
  const entries = history.nodes.map(node => {
    if (seen.has(node.revision_id)) throw new RangeError('Duplicate revision ID')
    seen.add(node.revision_id)
    seconds(node.observed_at)
    return { time: seconds(node.claimed_at), node }
  })

  entries.sort(({ time: a }, { time: b }) => {
    if (a === b) return 0
    if (a === null) return 1
    if (b === null) return -1
    return a < b ? -1 : 1
  })
  return entries.map(({ node }) => ({ ...node, parents: [...node.parents] }))
}
