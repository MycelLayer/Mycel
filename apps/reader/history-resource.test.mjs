import assert from 'node:assert/strict'
import { test } from 'node:test'
import { historyResource } from './src/history-resource.ts'

const expected = Object.freeze({
  dataset: 'sample-01', doc_id: 'doc:places',
  revisionIds: Object.freeze(['rev:a', 'rev:b', 'rev:merge']),
})
const node = (revision_id, parents = [], extra = {}) => ({
  revision_id, parents, author: null, editor: null, claimed_at: null, observed_at: null, ...extra,
})
const a = node('rev:a', [], { claimed_at: '09007199254740992', git_commit: null })
const b = node('rev:b', ['rev:unlisted'], { author: 'pk:author', editor: 'pk:editor', observed_at: '0' })
const merge = node('rev:merge', ['rev:b', 'rev:a'], {
  claimed_at: '9007199254740993', git_commit: 'a'.repeat(40),
})
const resource = (nodes, extra = {}) => ({
  schema: 1, dataset: expected.dataset, doc_id: expected.doc_id, nodes, ...extra,
})

test('retains export and merge parent order, null roles, unlisted parents and optional Git provenance', () => {
  const nodes = Object.freeze([merge, a, b].map(n => Object.freeze({
    ...n, parents: Object.freeze([...n.parents]), extra: 'ignored',
  })))
  const original = Object.freeze(resource(nodes, { extra: 'ignored' }))
  const result = historyResource(original, expected)
  assert.deepEqual(result, resource([merge, a, b]))
  assert.notEqual(result, original)
  assert.notEqual(result.nodes, nodes)
  for (let i = 0; i < nodes.length; i++) {
    assert.notEqual(result.nodes[i], nodes[i])
    assert.notEqual(result.nodes[i].parents, nodes[i].parents)
  }
  assert.equal(Object.hasOwn(result.nodes[2], 'git_commit'), false)
})

test('decoded data and original data do not share mutable objects or arrays', () => {
  const input = resource([a, b, merge].map(n => ({ ...n, parents: [...n.parents] })))
  const result = historyResource(input, expected)
  input.nodes[2].parents.reverse()
  input.nodes[0].claimed_at = '1'
  result.nodes[1].parents.push('rev:added')
  assert.deepEqual(result.nodes[2].parents, ['rev:b', 'rev:a'])
  assert.equal(result.nodes[0].claimed_at, a.claimed_at)
  assert.deepEqual(input.nodes[1].parents, b.parents)
})

test('requires the envelope identity and exact schema 1', () => {
  for (const value of [null, [], {}, 1, resource([a,b,merge], { schema: 2 }),
    resource([a,b,merge], { schema: '1' }), resource([a,b,merge], { dataset: 'Sample-01' }),
    resource([a,b,merge], { doc_id: 'doc:other' }), resource([a,b,merge], { nodes: {} })]) {
    assert.throws(() => historyResource(value, expected))
  }
  assert.throws(() => historyResource(resource([a,b,merge]), { ...expected, doc_id: 'doc:PLACES' }))
})

test('requires exactly one node for every listed revision without deriving order from the list', () => {
  for (const nodes of [[a,b], [a,b,b], [a,b,merge, node('rev:other')],
    [a,b,node('rev:other')], [a,b,merge,merge]]) {
    assert.throws(() => historyResource(resource(nodes), expected))
  }
  assert.throws(() => historyResource(resource([a,b,merge]), {
    ...expected, revisionIds: ['rev:a', 'rev:a', 'rev:b', 'rev:merge'],
  }))
  assert.deepEqual(historyResource(resource([]), { ...expected, revisionIds: [] }), resource([]))
})

test('rejects non-decimal clocks while preserving unknown and exact decimal strings', () => {
  for (const field of ['claimed_at', 'observed_at']) {
    for (const value of [undefined, '', 0, -1, ' 1', '1\n', '-1', '+1', '1.0', '1e3', '１２', {}]) {
      assert.throws(() => historyResource(resource([{ ...a, [field]: value }, b, merge]), expected),
        field + ': ' + String(value))
    }
  }
})

test('validates node IDs, parent arrays, role types and optional Git provenance', () => {
  for (const extra of [
    { revision_id: '' }, { revision_id: 7 }, { parents: null }, { parents: 'rev:b' },
    { parents: [null] }, { parents: [1] }, { parents: [''] }, { parents: [' '] },
    { author: undefined }, { author: {} }, { editor: false }, { editor: [] },
    { git_commit: 123 }, { git_commit: {} }, { git_commit: '' },
  ]) assert.throws(() => historyResource(resource([{ ...a, ...extra }, b, merge]), expected))
  for (const invalid of [null, {}, []]) {
    assert.throws(() => historyResource(resource([invalid,b,merge]), expected))
  }
})
