import assert from 'node:assert/strict'
import { test } from 'node:test'
import { historyRows } from './src/history-rows.ts'

const root = (revision_id, claimed_at) => ({
  revision_id, parents: [], author: null, editor: null, claimed_at, observed_at: null,
})

test('independent transcriptions stay parentless with unknown authors', () => {
  const a = root('rev:a', '10'), b = root('rev:b', '9')
  const rows = historyRows({ nodes: [a, b] })
  assert.deepEqual(rows, [b, a])
  assert.notEqual(rows[0], b)
  assert.notEqual(rows[0].parents, b.parents)
})

test('keeps Git provenance and ordered merge edges without changing frozen inputs', () => {
  const parents = Object.freeze(['rev:external', 'rev:early'])
  const late = Object.freeze({ ...root('rev:late', '20'), parents, git_commit: 'a'.repeat(40) })
  const early = Object.freeze({
    ...root('rev:early', '12'), parents: Object.freeze([]),
    author: 'pk:fixture', editor: 'editor:demo', observed_at: '30',
  })
  const nodes = Object.freeze([late, early])
  const rows = historyRows(Object.freeze({ nodes }))
  assert.deepEqual(rows, [early, late])
  assert.deepEqual(nodes, [late, early])
  assert.notEqual(rows[1].parents, parents)
})

test('orders adjacent unsafe integers exactly and keeps the input order for numeric ties', () => {
  const nodes = [
    root('rev:later', '9007199254740993'),
    root('rev:first', '9007199254740992'),
    root('rev:second', '09007199254740992'),
    root('rev:zero', '0'),
  ]
  assert.deepEqual(historyRows({ nodes }), [nodes[3], nodes[1], nodes[2], nodes[0]])
})

test('keeps unknown claims last without substituting the observation', () => {
  const unknown = { ...root('rev:z', null), observed_at: '1' }
  const neither = root('rev:a', null)
  const known = root('rev:k', '7')
  assert.deepEqual(historyRows({ nodes: [unknown, known, neither] }), [known, unknown, neither])
  assert.deepEqual(historyRows({ nodes: [] }), [])
})

test('rejects duplicate revision IDs even when claims differ', () => {
  assert.throws(() => historyRows({ nodes: [root('rev:a', '1'), root('rev:a', '2')] }), RangeError)
})

test('validates both timestamps even for a single unsorted node', () => {
  for (const field of ['claimed_at', 'observed_at']) {
    for (const value of [1, '', ' 9', '9\n', '-1', '+1', '1.5', '1e3', '0x10', undefined]) {
      const node = { ...root('rev:a', '1'), [field]: value }
      assert.throws(() => historyRows({ nodes: [node] }), RangeError)
    }
  }
})
