import assert from 'node:assert/strict'
import { test } from 'node:test'
import { historyRows } from './src/history-rows.ts'

test('a gap in a deep reversed history leaves the missing parent unresolved', () => {
  const gap = 2048
  // Cross a decimal width boundary beyond Number.MAX_SAFE_INTEGER.
  const start = 10n ** 16n - BigInt(gap)
  const id = i => `rev:${i}`
  const time = i => String(start + BigInt(i))
  const nodes = Array.from({ length: 2 * gap + 1 }, (_, i) => ({
    revision_id: id(i), parents: i === 0 ? [] : [id(i - 1)],
    author: null, editor: null, claimed_at: time(i), observed_at: null,
  }))
  nodes.splice(gap, 1)
  const child = nodes[gap]
  const rows = historyRows({ nodes: nodes.reverse() })

  assert.equal(rows.length, 2 * gap)
  for (const [index, row] of rows.entries()) {
    const i = index < gap ? index : index + 1
    assert.equal(row.revision_id, id(i))
    assert.equal(row.claimed_at, time(i))
    assert.deepEqual(row.parents, i === 0 ? [] : [id(i - 1)])
  }

  assert.equal(rows[gap].parents.includes(rows[gap - 1].revision_id), false)
  rows[gap].parents[0] = 'rev:edited'
  assert.deepEqual(child.parents, [id(gap)])
})
