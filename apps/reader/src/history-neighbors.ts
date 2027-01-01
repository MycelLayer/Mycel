import type { HistoryNode } from './history-rows'

/** Resolve one hop of Reader API §3 without reordering or filling in missing edges. */
export function historyNeighbors(nodes: readonly HistoryNode[], selectedId: string) {
  const byId = new Map<string, HistoryNode>()
  const children: string[] = []
  for (const node of nodes) {
    if (byId.has(node.revision_id)) throw new RangeError('Duplicate revision ID')
    byId.set(node.revision_id, node)
    if (node.parents.includes(selectedId)) children.push(node.revision_id)
  }

  const selected = byId.get(selectedId)
  if (!selected) throw new RangeError('Unknown revision ID')
  const parents = selected.parents.map(revision_id => ({
    revision_id, available: byId.has(revision_id),
  }))
  return { parents, children }
}
