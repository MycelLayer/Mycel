import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { reconstructQuote } from './src/quote-ranges.ts'
import { verificationStatus } from './src/verification-status.ts'

const file = new URL('../../fixtures/reader-conformance/v1.json', import.meta.url)
const suite = JSON.parse(await readFile(file, 'utf8'))
assert.equal(suite.version, 1)
assert.ok(suite.cases.length > 0)
assert.equal(new Set(suite.cases.map(c => c.id)).size, suite.cases.length)

for (const { id, operation, input, expected } of suite.cases) {
  test('Reader v1 · ' + id, () => {
    const before = structuredClone(input)
    if (operation === 'reconstructQuote') {
      const read = () => reconstructQuote(input.view, input.ranges)
      if (expected.error === 'INVALID_SELECTION') assert.throws(read, RangeError)
      else assert.deepEqual(read(), expected)
    } else if (operation === 'verificationStatus') {
      assert.deepEqual(verificationStatus(input.selected, input.report), expected)
    } else assert.fail('Unknown operation ' + operation)
    assert.deepEqual(input, before)
  })
}
