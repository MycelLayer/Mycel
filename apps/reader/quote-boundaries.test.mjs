import assert from 'node:assert/strict'
import { test } from 'node:test'
import { reconstructQuote } from './src/quote-ranges.ts'

const content = 'A𠮷e\u0301，\r\nZ'
const scalars = ['A', '𠮷', 'e', '\u0301', '，', '\r', '\n', 'Z']
const view = {
  doc_id: 'doc:boundaries',
  revision_id: 'rev:1',
  blocks: [{ block_id: 'line', content, children: [] }],
}

test('every nonempty scalar interval preserves the exact text and offsets', () => {
  for (let start = 0; start < scalars.length; start++) {
    for (let end = start + 1; end <= scalars.length; end++) {
      const interval = `[${start}, ${end})`
      const ranges = [{ block_id: 'line', start, end }]
      const result = reconstructQuote(view, ranges)
      assert.equal(result.quote, scalars.slice(start, end).join(''), interval)
      const expected = [{ block_id: 'line', start, end }]
      assert.deepEqual(result.ranges, expected, interval)
      assert.deepEqual(ranges, expected, interval)
    }
  }
})

test('rejects an empty selection, an empty interval and an end that fits only in UTF-16', () => {
  assert.throws(() => reconstructQuote(view, []), RangeError)
  assert.throws(() => reconstructQuote(view, [{ block_id: 'line', start: 2, end: 2 }]), RangeError)
  assert.throws(() => reconstructQuote(view, [{ block_id: 'line', start: 0, end: content.length }]), RangeError)
})
