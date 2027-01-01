import assert from 'node:assert/strict'
import { test } from 'node:test'
import { verificationStatus } from './src/verification-status.ts'

const selected = Object.freeze({ doc_id: 'doc:places', revision_id: 'rev:aa' })
const keys = Object.freeze(['key:a', 'key:b'])
const complete = Object.freeze({
  ...selected, integrity: 'match', signature: 'valid', signing_key_ids: keys,
})

test('returns independent successes with the checked revision and reported key IDs', () => {
  const result = verificationStatus(selected, complete)
  assert.deepEqual(result, {
    ...selected, integrity: 'passed', signature: 'passed', signing_key_ids: keys,
  })
  assert.notEqual(result.signing_key_ids, keys)
})

test('missing evidence never hides a failure or supplies success for the other check', () => {
  const content = [
    ['match', 'passed'], ['mismatch', 'failed'], ['missing-evidence', 'incomplete'], [undefined, 'incomplete'],
  ]
  const signatures = [
    ['valid', 'passed'], ['invalid', 'failed'], ['missing-evidence', 'incomplete'], [undefined, 'incomplete'],
  ]
  for (const [integrity, expectedContent] of content) {
    for (const [signature, expectedSignature] of signatures) {
      const result = verificationStatus(selected, { ...selected, integrity, signature })
      assert.deepEqual(result, {
        ...selected, integrity: expectedContent, signature: expectedSignature, signing_key_ids: [],
      })
    }
  }
})

test('key IDs alone do not establish a result, and a failure retains the reported keys', () => {
  const onlyKeys = { ...selected, signing_key_ids: keys }
  assert.deepEqual(verificationStatus(selected, onlyKeys), {
    ...selected, integrity: 'incomplete', signature: 'incomplete', signing_key_ids: keys,
  })
  assert.deepEqual(verificationStatus(selected, { ...complete, signature: 'invalid' }), {
    ...selected, integrity: 'passed', signature: 'failed', signing_key_ids: keys,
  })
})

test('missing reports and navigation clear both statuses and the previous signing keys', () => {
  for (const target of [selected, { ...selected, revision_id: 'rev:bb' }, { ...selected, doc_id: 'doc:other' }]) {
    const expected = { ...target, integrity: 'incomplete', signature: 'incomplete', signing_key_ids: [] }
    assert.deepEqual(verificationStatus(target), expected)
    assert.deepEqual(verificationStatus(target, null), expected)
    if (target !== selected) assert.deepEqual(verificationStatus(target, complete), expected)
  }
})
