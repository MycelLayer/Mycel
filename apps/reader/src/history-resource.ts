import { z } from 'zod'
import type { HistoryNode } from './history-rows'

export interface HistoryIdentity {
  readonly dataset: string
  readonly doc_id: string
  readonly revisionIds: readonly string[]
}

export interface HistoryResource {
  readonly schema: 1
  readonly dataset: string
  readonly doc_id: string
  readonly nodes: readonly HistoryNode[]
}

const id = z.string().regex(/\S/)
const clock = z.string().regex(/^[0-9]+$/).nullable()
const node = z.object({
  revision_id: id,
  parents: z.array(id),
  author: id.nullable(),
  editor: id.nullable(),
  claimed_at: clock,
  observed_at: clock,
  git_commit: id.nullable().optional(),
})
const history = z.object({
  schema: z.literal(1),
  dataset: id,
  doc_id: id,
  nodes: z.array(node),
})

/**
 * Decode Reader API §3 against the pinned manifest's identity and revision list.
 * The list supplies membership, not order. Parent references may be unresolved.
 * This validates the resource shape, not the authenticity of its revisions.
 */
export function historyResource(value: unknown, expected: HistoryIdentity): HistoryResource {
  const data = history.parse(value)
  if (data.dataset !== expected.dataset || data.doc_id !== expected.doc_id) {
    throw new RangeError('History does not match the requested document')
  }

  const remaining = new Set(expected.revisionIds)
  if (remaining.size !== expected.revisionIds.length) {
    throw new RangeError('Duplicate listed revision ID')
  }
  for (const { revision_id } of data.nodes) {
    if (!remaining.delete(revision_id)) {
      throw new RangeError('Duplicate or unlisted history revision ID')
    }
  }
  if (remaining.size) throw new RangeError('Missing history revision ID')
  return data
}
