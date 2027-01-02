import assert from 'node:assert/strict'
import { test } from 'node:test'
import { verificationStatus } from './src/verification-status.ts'

const selected = { doc_id: 'doc:atlas', revision_id: 'rev:shared' }
const other = { ...selected, doc_id: 'doc:index' }
const keys = ['key:one', 'key:two']

// An omitted field is absent from the report, as it would be after parsing JSON.
const integrityCases = [
  [{ integrity: 'match' }, 'passed'],
  [{ integrity: 'mismatch' }, 'failed'],
  [{ integrity: 'missing-evidence' }, 'incomplete'],
  [{}, 'incomplete'],
]
const signatureCases = [
  [{ signature: 'valid' }, 'passed'],
  [{ signature: 'invalid' }, 'failed'],
  [{ signature: 'missing-evidence' }, 'incomplete'],
  [{}, 'incomplete'],
]

test('key metadata neither couples the two checks nor follows a revision into another document', () => {
  for (const [content, integrity] of integrityCases) {
    for (const [proof, signature] of signatureCases) {
      const report = { ...selected, ...content, ...proof, signing_key_ids: [...keys] }
      const pair = `${content.integrity ?? 'omitted'} / ${proof.signature ?? 'omitted'}`
      assert.deepEqual(verificationStatus(selected, report), {
        ...selected, integrity, signature, signing_key_ids: keys,
      }, pair)
      assert.deepEqual(verificationStatus(other, report), {
        ...other, integrity: 'incomplete', signature: 'incomplete', signing_key_ids: [],
      }, `other document: ${pair}`)
    }
  }
})
