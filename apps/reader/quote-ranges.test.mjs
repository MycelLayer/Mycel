import assert from 'node:assert/strict'
import { test } from 'node:test'
import { reconstructQuote } from './src/quote-ranges.ts'

const block = (block_id, content, children = []) => ({ block_id, content, children })
const range = (block_id, start, end) => ({ block_id, start, end })
const view = {
  doc_id: 'doc:places',
  revision_id: 'rev:aa',
  blocks: [
    block('heading', ' 志𠮷野 ', [
      block('line', 'a\u0301，b。', [block('note', '內文')]),
      block('sibling', '  next\r\n'),
    ]),
    block('last', '終'),
  ],
}

test('counts scalars in an exact nested selection and returns independent pins and ranges', () => {
  const ranges = [range('heading', 2, 4), range('line', 0, 3)]
  const original = structuredClone({ view, ranges })
  const result = reconstructQuote(view, ranges)
  assert.deepEqual(result, {
    doc_id: view.doc_id, revision_id: 'rev:aa', ranges, quote: '𠮷野\na\u0301，',
  })
  assert.notEqual(result.ranges, ranges)
  assert.notEqual(result.ranges[0], ranges[0])
  assert.deepEqual({ view, ranges }, original)
})

test('keeps full blocks, whitespace and punctuation in preorder across a subtree boundary', () => {
  const ranges = [range('note', 0, 2), range('sibling', 0, 8), range('last', 0, 1)]
  assert.equal(reconstructQuote(view, ranges).quote, '內文\n  next\r\n\n終')
  assert.equal(reconstructQuote(view, [range('line', 1, 2)]).quote, '\u0301')
  assert.equal(reconstructQuote(view, [range('line', 0, 5)]).quote, 'a\u0301，b。')
})

test('the same block ID resolves against the supplied revision only', () => {
  const other = { ...view, revision_id: 'rev:bb', blocks: [block('last', '乙')] }
  const ranges = [range('last', 0, 1)]
  assert.deepEqual(reconstructQuote(other, ranges), {
    doc_id: view.doc_id, revision_id: 'rev:bb', ranges, quote: '乙',
  })
  assert.equal(reconstructQuote(view, ranges).quote, '終')
})

function rejects(input, ranges) {
  const before = structuredClone({ input, ranges })
  assert.throws(() => reconstructQuote(input, ranges), RangeError)
  assert.deepEqual({ input, ranges }, before)
}

test('rejects missing, repeated or reversed ranges instead of returning a prefix', () => {
  const first = range('heading', 0, 1)
  rejects(view, [])
  rejects(view, [first, range('missing', 0, 1)])
  rejects(view, [first, range('heading', 2, 3)])
  rejects(view, [range('line', 0, 1), first])
  rejects(view, [range('sibling', 0, 1), range('note', 0, 1)])
  const duplicate = { ...view, blocks: [...view.blocks, block('note', 'other')] }
  rejects(duplicate, [first])
  rejects(duplicate, [range('note', 0, 1)])
})

test('rejects invalid bounds including an end that fits only in UTF-16 code units', () => {
  for (const [start, end] of [
    [-1, 1], [0, 0], [2, 1], [0, 6], [0.5, 1], [0, 1.5], [NaN, 1], [0, Infinity], ['0', 1],
  ]) rejects(view, [range('heading', start, end)])
  rejects(view, [range('heading', 2, 4), range('line', 0, 6)])
})

test('requires a complete pin and scalar text', () => {
  const last = [range('last', 0, 1)]
  rejects({ ...view, doc_id: '' }, last)
  rejects({ ...view, revision_id: '' }, last)
  rejects({ ...view, blocks: [block('', 'a')] }, [range('', 0, 1)])
  rejects({ ...view, blocks: [block('last', '\uD800')] }, last)
})
