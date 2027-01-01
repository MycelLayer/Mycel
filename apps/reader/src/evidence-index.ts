import { z } from 'zod'

export interface EvidenceIdentity {
  readonly dataset: string
  readonly doc_id: string
  readonly revision_id: string
}

const id = z.string().regex(/\S/)
const index = z.object({
  schema: z.literal(1),
  dataset: id,
  doc_id: id,
  revision_id: id,
  objects: z.array(z.object({ id, path: id })),
})

/**
 * Check a decoded Reader API §5 index and return copied references in export order.
 * This checks the requested identity and local paths only. The objects themselves
 * are still needed to establish completeness and integrity.
 */
export function evidenceIndex(value: unknown, expected: EvidenceIdentity) {
  const data = index.parse(value)
  if (data.dataset !== expected.dataset || data.doc_id !== expected.doc_id ||
      data.revision_id !== expected.revision_id) {
    throw new RangeError('Evidence index does not match the requested revision')
  }

  const ids = new Set<string>()
  const paths = new Set<string>()
  for (const { id, path } of data.objects) {
    const parts = path.split('/')
    if (parts.length < 3 || parts[0] !== 'v1' || parts[1] !== data.dataset ||
        parts.some(s => !/^[\w.-]+$/.test(s) || s === '.' || s === '..')) {
      throw new RangeError('Invalid evidence object path')
    }
    if (ids.has(id) || paths.has(path)) throw new RangeError('Duplicate evidence object ID or path')
    ids.add(id)
    paths.add(path)
  }
  if (!ids.has(data.revision_id)) throw new RangeError('Missing target revision')
  return data.objects
}
