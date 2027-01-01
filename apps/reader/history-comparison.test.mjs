import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createServer } from 'vite'
import { parseCompareRoute } from './src/compare-links.ts'

// Resolve the helper's extensionless imports as the Reader does, without
// starting a browser, opening a listening socket or fetching any resources.
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
let formatHistoryComparison
try {
  ({ formatHistoryComparison } = await server.ssrLoadModule('/src/history-comparison.ts'))
} finally {
  await server.close()
}

const left = Object.freeze({ revisionId: 'rev:aa', blockId: 'blk:first' })
const right = Object.freeze({ revisionId: 'rev:bb', blockId: 'blk:second' })
const input = Object.freeze({
  collectionId: 'demo', documentId: 'doc:places',
  revisionIds: Object.freeze(['rev:bb', 'rev:aa']), left, right,
  mode: 'inline', punct: 'ignore',
})

function check(value, expectedLeft, expectedRight) {
  const fragment = formatHistoryComparison(value)
  assert.deepEqual(parseCompareRoute(fragment), {
    left: expectedLeft, right: expectedRight, mode: value.mode, punct: value.punct,
  })
  return fragment
}

test('keeps each chosen block pinned to its revision in either order', () => {
  const a = ['demo', 'doc:places', 'rev:aa', 'blk:first']
  const b = ['demo', 'doc:places', 'rev:bb', 'blk:second']
  const forward = check(input, a, b)
  const reverse = check({ ...input, left: right, right: left }, b, a)
  assert.notEqual(forward, reverse)
})

test('permits two blocks in a single listed revision and all explicit settings', () => {
  const same = { ...right, revisionId: left.revisionId }
  for (const mode of ['split', 'inline']) for (const punct of ['keep', 'ignore']) {
    check({ ...input, right: same, mode, punct },
      ['demo', 'doc:places', 'rev:aa', 'blk:first'],
      ['demo', 'doc:places', 'rev:aa', 'blk:second'])
  }
})

test('round-trips opaque reserved characters and Unicode without altering IDs', () => {
  const value = {
    ...input, collectionId: '經/典', documentId: 'doc:?%#',
    revisionIds: ['rev:%2F', 'rev:𠮷+'],
    left: { revisionId: 'rev:%2F', blockId: 'blk:a/b?#' },
    right: { revisionId: 'rev:𠮷+', blockId: 'blk:two words' },
  }
  check(value, ['經/典', 'doc:?%#', 'rev:%2F', 'blk:a/b?#'],
    ['經/典', 'doc:?%#', 'rev:𠮷+', 'blk:two words'])
})

test('rejects missing selections and missing or empty block IDs on either side', () => {
  for (const side of ['left', 'right']) {
    for (const selection of [undefined, null, { revisionId: 'rev:aa' },
      { revisionId: 'rev:aa', blockId: '' }, { revisionId: 'rev:aa', blockId: null }]) {
      assert.throws(() => formatHistoryComparison({ ...input, [side]: selection }), RangeError)
    }
  }
})

test('rejects missing and unlisted revisions, including an empty revision list', () => {
  for (const side of ['left', 'right']) {
    for (const revisionId of ['', null, undefined, 'rev:missing', 'REV:AA']) {
      assert.throws(() => formatHistoryComparison({ ...input,
        [side]: { revisionId, blockId: 'blk:first' },
      }), RangeError)
    }
  }
  assert.throws(() => formatHistoryComparison({ ...input, revisionIds: [] }), RangeError)
})

test('uses the formatter validation for IDs and explicit display settings', () => {
  for (const overrides of [
    { collectionId: '' }, { documentId: '' },
    { mode: undefined }, { mode: 'wide' }, { punct: undefined }, { punct: 'drop' },
  ]) {
    assert.throws(() => formatHistoryComparison({ ...input, ...overrides }), TypeError)
  }
})
