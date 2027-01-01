import type { HistoryNode } from './history-rows'

interface Edge {
  parent: string
  child: string
}

/** Lay out only the parent edges recorded in Reader API §3. */
export function historyGraph(nodes: readonly HistoryNode[]) {
  const pending = new Map<string, { remaining: number, column: number, children: string[] }>()
  for (const { revision_id } of nodes) {
    if (pending.has(revision_id)) throw new RangeError('Duplicate revision ID')
    pending.set(revision_id, { remaining: 0, column: 0, children: [] })
  }

  const edges: Edge[] = []
  const unresolved: Edge[] = []
  const ready: string[] = []
  for (const { revision_id: child, parents } of nodes) {
    const entry = pending.get(child)!
    for (const parent of parents) {
      const source = pending.get(parent)
      if (source) {
        edges.push({ parent, child })
        source.children.push(child)
        entry.remaining++
      } else {
        unresolved.push({ parent, child })
      }
    }
    if (entry.remaining === 0) ready.push(child)
  }

  // A column is final once every known parent has contributed its depth.
  for (const id of ready) {
    const parent = pending.get(id)!
    for (const child of parent.children) {
      const entry = pending.get(child)!
      entry.column = Math.max(entry.column, parent.column + 1)
      if (--entry.remaining === 0) ready.push(child)
    }
  }
  if (ready.length !== nodes.length) throw new RangeError('Cycle in revision history')

  // Map insertion order preserves input order even when a child preceded its parents.
  const positions = new Map<string, { column: number, row: number }>()
  const rows: number[] = []
  for (const [id, { column }] of pending) {
    const row = rows[column] ?? 0
    positions.set(id, { column, row })
    rows[column] = row + 1
  }
  return { positions, edges, unresolved }
}
