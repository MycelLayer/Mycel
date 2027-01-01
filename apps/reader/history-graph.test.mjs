import assert from 'node:assert/strict'
import { test } from 'node:test'
import { historyGraph } from './src/history-graph.ts'

const node = (revision_id, ...parents) => Object.freeze({
  revision_id, parents: Object.freeze(parents),
  claimed_at: '12', observed_at: null, author: 'pk:shared', editor: null,
})

test('a shuffled merge follows its deepest parent, with rows in input order', () => {
  const nodes = Object.freeze([
    node('merge', 'left', 'tip'), node('tip', 'right'), node('right', 'root'),
    node('root'), node('left', 'root'),
  ])
  const graph = historyGraph(nodes)
  assert.deepEqual(graph.positions, new Map([
    ['root', { column: 0, row: 0 }],
    ['right', { column: 1, row: 0 }],
    ['left', { column: 1, row: 1 }],
    ['tip', { column: 2, row: 0 }],
    ['merge', { column: 3, row: 0 }],
  ]))
  assert.deepEqual(graph.edges, [
    { parent: 'left', child: 'merge' }, { parent: 'tip', child: 'merge' },
    { parent: 'right', child: 'tip' }, { parent: 'root', child: 'right' },
    { parent: 'root', child: 'left' },
  ])
  assert.deepEqual(graph.unresolved, [])
})

test('a shared date and author imply no ancestry between independent transcriptions', () => {
  const nodes = [node('z'), node('a')]
  assert.deepEqual(historyGraph(nodes), {
    positions: new Map([['z', { column: 0, row: 0 }], ['a', { column: 0, row: 1 }]]),
    edges: [], unresolved: [],
  })
})

test('missing parents stay attached to their children without adding a column', () => {
  const graph = historyGraph([node('b', 'outside', 'a'), node('a', 'outside')])
  assert.deepEqual(graph.positions, new Map([
    ['a', { column: 0, row: 0 }], ['b', { column: 1, row: 0 }],
  ]))
  assert.deepEqual(graph.edges, [{ parent: 'a', child: 'b' }])
  assert.deepEqual(graph.unresolved, [
    { parent: 'outside', child: 'b' }, { parent: 'outside', child: 'a' },
  ])
})

test('rejects duplicate IDs, self-links and cycles outside a valid branch', () => {
  assert.throws(() => historyGraph([node('a'), node('a')]), /Duplicate revision ID/)
  assert.throws(() => historyGraph([node('a', 'a')]), /cycle/i)
  assert.throws(() => historyGraph([node('root'), node('a', 'b'), node('b', 'a')]), /cycle/i)
})
