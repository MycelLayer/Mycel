import assert from 'node:assert/strict'
import { test } from 'node:test'
import { evidenceIndex } from './src/evidence-index.ts'

const root = 'v1/sample-01/objects/'
const a = { dataset: 'sample-01', doc_id: 'doc:places', revision_id: 'rev:aa' }
const b = { ...a, revision_id: 'rev:bb' }
const first = [
  { id: 'rev:aa', path: root + 'a.bin' },
  { id: 'patch:p1', path: root + 'p1.bin' },
]
const second = [
  { id: 'rev:bb', path: root + 'b.bin' },
  { id: 'patch:p2', path: root + 'p2.bin' },
  ...first,
]
const index = { schema: 1, ...a, objects: first }

test('both §5 examples return fresh entries in source order without extension fields', () => {
  for (const [expected, entries] of [[a, first], [b, second]]) {
    const objects = Object.freeze(entries.map(entry => Object.freeze({ ...entry, hint: true })))
    const result = evidenceIndex({ schema: 1, ...expected, objects, label: 'test' }, expected)
    assert.deepEqual(result, entries)
    assert.notEqual(result, objects)
    for (const [i, entry] of result.entries()) assert.notEqual(entry, objects[i])
  }
})

test('rejects stale or mismatched identities even if the requested ID is present', () => {
  assert.throws(() => evidenceIndex({ schema: 1, ...b, objects: second }, a))
  for (const wrong of [{ dataset: 'Sample-01' }, { doc_id: 'Doc:places' }, { revision_id: 'rev:aa ' }]) {
    assert.throws(() => evidenceIndex(index, { ...a, ...wrong }))
  }
})

test('requires a schema 1 envelope, nonblank IDs and an array of entries', () => {
  for (const invalid of [null, [], 1, {}, { ...index, schema: '1' }, { ...index, schema: 2 },
    { ...index, objects: {} }, { ...index, objects: [] }, { ...index, doc_id: null }]) {
    assert.throws(() => evidenceIndex(invalid, a))
  }
  for (const entry of [null, [], {}, { id: 'x' }, { path: root + 'x' },
    { id: 1, path: root + 'x' }, { id: ' ', path: root + 'x' }, { id: 'x', path: 2 }]) {
    assert.throws(() => evidenceIndex({ ...index, objects: [...first, entry] }, a))
  }
  assert.throws(() => evidenceIndex({ ...index, doc_id: '' }, { ...a, doc_id: '' }))
})

test('rejects duplicate IDs, conflicting paths and a missing revision', () => {
  for (const objects of [
    [...first, first[0]],
    [...first, { id: first[0].id, path: root + 'other' }],
    [...first, { id: 'rev:other', path: first[0].path }],
    [first[1]],
  ]) assert.throws(() => evidenceIndex({ ...index, objects }, a))
})

test('accepts only plain paths inside the pinned dataset', () => {
  for (const path of ['', ' ', '/v1/sample-01/a', 'https://reader.example/a', 'v1/sample-012/a',
    'v1/other/a', root, root + './a', root + '../a', root + '/a', root + '%61', root + 'a?x',
    root + 'a#x', root + 'a\\b', root + 'é']) {
    assert.throws(() => evidenceIndex({ ...index, objects: [{ id: a.revision_id, path }] }, a))
  }
})

test('preserves order without inferring ancestry or requiring a complete history', () => {
  const objects = [first[1], first[0]]
  assert.deepEqual(evidenceIndex({ ...index, objects }, a), objects)
  assert.deepEqual(evidenceIndex({ ...index, objects: [first[0]] }, a), [first[0]])
})
