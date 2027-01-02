import assert from 'node:assert/strict'
import { test } from 'node:test'
import { reconstructQuote } from './src/quote-ranges.ts'

function deepView() {
  const root = { block_id: 'root', content: '「𠮷野」', children: [] }
  let leaf = root
  for (let i = 1; i < 12_000; i++) {
    const child = { block_id: `line:${i}`, content: '…', children: [] }
    leaf.children.push(child)
    leaf = child
  }
  leaf.content = '終。 '
  const view = { doc_id: 'doc:deep', revision_id: 'rev:deep', blocks: [root] }
  const ranges = [
    { block_id: root.block_id, start: 1, end: 3 },
    { block_id: leaf.block_id, start: 0, end: 2 },
  ]
  return { view, ranges, leaf }
}

test('pins the first and last slices of a 12,000-block chain in preorder', () => {
  const { view, ranges } = deepView()
  const result = reconstructQuote(view, ranges)
  assert.equal(result.quote, '𠮷野\n終。')
  assert.equal(result.doc_id, 'doc:deep')
  assert.equal(result.revision_id, 'rev:deep')
  assert.deepEqual(result.ranges, ranges)
  assert.throws(() => reconstructQuote(view, [ranges[1], ranges[0]]), RangeError)
})

test('checks for duplicate IDs even below the last selected block', () => {
  const { view, ranges, leaf } = deepView()
  leaf.children.push({ block_id: 'line:1', content: 'duplicate', children: [] })
  assert.throws(() => reconstructQuote(view, ranges), RangeError)
})
