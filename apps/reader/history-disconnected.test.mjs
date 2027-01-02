import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { historyRows } from './src/history-rows.ts'

const editions = JSON.parse(readFileSync(
  new URL('../reader-export/fixture/daodejing.json', import.meta.url), 'utf8',
))
const roots = editions.map(({ revision }) => ({
  revision_id: revision.revision_id, parents: [...revision.parents],
  author: revision.author, editor: null,
  claimed_at: String(revision.timestamp), observed_at: null,
}))

test('sharing a document and source block does not connect independent transcriptions', () => {
  assert.equal(editions.length, 3)
  const { revision, patch } = editions[0]
  const block = patch.ops[0].new_block.block_id
  assert.ok(revision.doc_id && block)
  for (const edition of editions) {
    assert.equal(edition.revision.doc_id, revision.doc_id)
    assert.equal(edition.patch.ops[0].new_block.block_id, block)
    assert.deepEqual(edition.revision.parents, [])
  }
  const ids = new Set(roots.map(node => node.revision_id))
  assert.equal(ids.size, 3)
  const rows = historyRows({ nodes: structuredClone(roots) })
  assert.equal(rows.length, 3)
  assert.deepEqual(new Set(rows.map(row => row.revision_id)), ids)
  for (const row of rows) assert.deepEqual(row.parents, [])
})

test('equal and missing claims keep input order, even when observations disagree', () => {
  const [a, b, c] = roots
  for (const claimed_at of ['10', null]) {
    const first = { ...c, claimed_at, observed_at: '30' }
    const second = { ...b, claimed_at, observed_at: '20' }
    const known = { ...a, claimed_at: '9' }
    for (const [left, right] of [[first, second], [second, first]]) {
      const nodes = structuredClone([left, known, right])
      assert.deepEqual(historyRows({ nodes }), [known, left, right])
    }
  }
})
