import assert from 'node:assert/strict'
import { test } from 'node:test'
import { quoteRangeFromOffsets } from './src/quote-offsets.ts'
import { reconstructQuote } from './src/quote-ranges.ts'

const block_id = 'blk:line'
const content = 'A𠮷e\u0301!'
const quote = (text, range) => reconstructQuote({
  doc_id: 'doc:places', revision_id: 'rev:aa',
  blocks: [{ block_id: range.block_id, content: text, children: [] }],
}, [range]).quote

test('converts explicit UTF-16 bounds to the same ascending scalar range in both directions', () => {
  for (const [anchor, focus] of [[1, 5], [5, 1]]) {
    const range = quoteRangeFromOffsets(block_id, content, anchor, focus)
    assert.deepEqual(range, { block_id, start: 1, end: 4 })
    assert.equal(quote(content, range), '𠮷e\u0301')
  }
})

test('preserves the astral character, combining mark and punctuation as separate scalars', () => {
  for (const [anchor, focus, start, end, expected] of [
    [1, 3, 1, 2, '𠮷'], [3, 4, 2, 3, 'e'], [4, 5, 3, 4, '\u0301'],
    [5, 6, 4, 5, '!'], [0, 6, 0, 5, content],
  ]) {
    const range = quoteRangeFromOffsets(block_id, content, anchor, focus)
    assert.deepEqual(range, { block_id, start, end })
    assert.equal(quote(content, range), expected)
  }
})

test('round-trips every scalar interval for adjacent surrogate pairs and original whitespace', () => {
  const scalars = [' ', '𠮷', '😀', 'e', '\u0301', '\r', '\n', '終']
  const text = scalars.join('')
  const boundaries = [0]
  for (const scalar of scalars) boundaries.push(boundaries.at(-1) + scalar.length)
  for (let start = 0; start < scalars.length; start++) {
    for (let end = start + 1; end <= scalars.length; end++) {
      const forward = quoteRangeFromOffsets(block_id, text, boundaries[start], boundaries[end])
      const reverse = quoteRangeFromOffsets(block_id, text, boundaries[end], boundaries[start])
      assert.deepEqual(forward, { block_id, start, end })
      assert.deepEqual(reverse, forward)
      assert.equal(quote(text, forward), scalars.slice(start, end).join(''))
    }
  }
})

test('rejects boundaries inside either adjacent surrogate pair regardless of drag direction', () => {
  for (const [anchor, focus] of [[0, 2], [2, 0], [2, 5], [5, 2]]) {
    assert.throws(() => quoteRangeFromOffsets(block_id, content, anchor, focus), RangeError)
  }
  for (const invalid of [1, 3]) {
    assert.throws(() => quoteRangeFromOffsets(block_id, '𠮷😀', invalid, 4), RangeError)
    assert.throws(() => quoteRangeFromOffsets(block_id, '𠮷😀', 4, invalid), RangeError)
  }
})

test('rejects unpaired surrogates anywhere in the block, even outside the selection', () => {
  for (const text of ['A\uD800', 'A\uDC00', '\uD800A', '\uDC00A', 'A\uDC00\uD800']) {
    assert.throws(() => quoteRangeFromOffsets(block_id, text, 0, 1), RangeError)
  }
})

test('rejects empty IDs, collapsed selections, noninteger and out-of-range bounds', () => {
  assert.throws(() => quoteRangeFromOffsets('', content, 0, 1), RangeError)
  assert.throws(() => quoteRangeFromOffsets(block_id, '', 0, 0), RangeError)
  for (const [anchor, focus] of [
    [0, 0], [3, 3], [-1, 1], [0, 7], [7, 0], [0.5, 3], [0, 3.5],
    [NaN, 1], [0, Infinity], ['0', 1], [0, null],
  ]) assert.throws(() => quoteRangeFromOffsets(block_id, content, anchor, focus), RangeError)
})
