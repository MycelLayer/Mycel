import assert from 'node:assert/strict'
import { test } from 'node:test'
import { historyNeighbors } from './src/history-neighbors.ts'

const node = (revision_id, ...parents) => Object.freeze({
  revision_id, parents: Object.freeze(parents),
  author: null, editor: null, claimed_at: null, observed_at: null,
})

const nodes = Object.freeze([
  node('rev:right', 'rev:root'),
  node('rev:other'),
  node('rev:merge', 'rev:left', 'rev:missing', 'rev:right'),
  node('rev:root'),
  node('rev:left', 'rev:root'),
])

test('a root lists only immediate branches in input order', () => {
  assert.deepEqual(historyNeighbors(nodes, 'rev:root'), {
    parents: [],
    children: ['rev:right', 'rev:left'],
  })
})

test('each branch finds the merge, including via its last parent edge', () => {
  for (const branch of ['rev:left', 'rev:right']) {
    assert.deepEqual(historyNeighbors(nodes, branch), {
      parents: [{ revision_id: 'rev:root', available: true }],
      children: ['rev:merge'],
    })
  }
})

test('a merge keeps its recorded order and the gap between available parents', () => {
  assert.deepEqual(historyNeighbors(nodes, 'rev:merge'), {
    parents: [
      { revision_id: 'rev:left', available: true },
      { revision_id: 'rev:missing', available: false },
      { revision_id: 'rev:right', available: true },
    ],
    children: [],
  })
})

test('unrelated nodes stay isolated and unresolved edges cannot be selected', () => {
  assert.deepEqual(historyNeighbors(nodes, 'rev:other'), { parents: [], children: [] })
  assert.throws(() => historyNeighbors(nodes, 'rev:missing'), RangeError)
  assert.throws(() => historyNeighbors([], 'rev:root'), RangeError)
})

test('duplicate IDs are ambiguous even outside the selected neighborhood', () => {
  assert.throws(() => historyNeighbors([...nodes, node('rev:other')], 'rev:root'), RangeError)
})
