import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { historyRows } from './src/history-rows.ts'

const fixture = name => JSON.parse(readFileSync(
  new URL(`../reader-export/fixture/${name}.json`, import.meta.url), 'utf8',
))

const node = ({ revision_id, parents, author, timestamp }) => ({
  revision_id, parents: [...parents], author, editor: null,
  claimed_at: String(timestamp), observed_at: null,
})

test('the exported fork keeps both siblings attached only to their shared root', () => {
  const root = fixture('rev')
  const { revisions } = fixture('groups')
  assert.equal(revisions.length, 2)
  const [left, right] = revisions
  assert.notEqual(left.revision_id, right.revision_id)
  assert.deepEqual(root.parents, [])
  for (const child of revisions) assert.deepEqual(child.parents, [root.revision_id])

  const expected = new Map([root, left, right].map(rev => [rev.revision_id, rev.parents]))
  assert.equal(expected.size, 3)
  for (const order of [[root, left, right], [right, root, left]]) {
    const rows = historyRows({ nodes: order.map(node) })
    assert.equal(rows.length, 3)
    assert.deepEqual(new Map(rows.map(row => [row.revision_id, row.parents])), expected)
  }
})
