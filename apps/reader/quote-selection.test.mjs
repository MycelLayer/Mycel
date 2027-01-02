import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createServer } from 'vite'

// Resolve the reader's extensionless TypeScript imports without opening a port.
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
const { buildQuoteSelection } = await server.ssrLoadModule('/src/quote-selection.ts')
  .finally(() => server.close())

const revision = { doc_id: 'doc:places', revision_id: 'rev:aa', source_id: 's1' }
const view = {
  dataset: 'sample-01',
  doc_id: 'doc:places',
  revision_id: 'rev:aa',
  blocks: [{
    block_id: 'heading', content: ' 志𠮷野',
    children: [{ block_id: 'note', content: 'a\u0301， ', children: [] }],
  }],
}
const ranges = [
  { block_id: 'heading', start: 2, end: 4 },
  { block_id: 'note', start: 0, end: 4 },
]

test('builds a schema 1 quote with the exact scalars and nested text', () => {
  const input = structuredClone(ranges)
  const selection = buildQuoteSelection('sample-01', 'demo', revision, view, input)
  assert.deepEqual(input, ranges)
  input[0].start = 0
  input.pop()
  assert.deepEqual(selection, {
    schema: 1, dataset: 'sample-01', collection_id: 'demo',
    doc_id: 'doc:places', revision_id: 'rev:aa', source_id: 's1',
    ranges, quote: '𠮷野\na\u0301， ',
  })
})

test('refuses to bind a view to a different document, revision or dataset', () => {
  for (const mismatch of [{ doc_id: 'doc:other' }, { revision_id: 'rev:bb' }, { dataset: 'other' }]) {
    assert.throws(() => buildQuoteSelection('sample-01', 'demo', revision, { ...view, ...mismatch }, ranges), RangeError)
  }
})

test('requires dataset, collection and revision source IDs', () => {
  assert.throws(() => buildQuoteSelection('', 'demo', revision, view, ranges), RangeError)
  assert.throws(() => buildQuoteSelection('sample-01', '', revision, view, ranges), RangeError)
  assert.throws(() => buildQuoteSelection('sample-01', 'demo', { ...revision, source_id: '' }, view, ranges), RangeError)
})

test('rejects empty, out-of-order and out-of-bounds selections', () => {
  for (const invalid of [[], [...ranges].reverse(), [{ ...ranges[0], end: 5 }]]) {
    assert.throws(() => buildQuoteSelection('sample-01', 'demo', revision, view, invalid), RangeError)
  }
})
