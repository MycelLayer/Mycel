import assert from 'node:assert/strict'
import { test } from 'node:test'
import { historyDates } from './src/history-dates.ts'

const node = (claimed_at, observed_at) => Object.freeze({
  revision_id: 'rev:a', parents: [], author: null, editor: null, claimed_at, observed_at,
})
const unknown = { state: 'unknown' }
const epoch = { state: 'known', seconds: '0', iso: '1970-01-01T00:00:00.000Z' }

test('a missing clock never borrows the other clock, including epoch zero', () => {
  assert.deepEqual(historyDates(node(null, null)), { claimed_at: unknown, observed_at: unknown })
  assert.deepEqual(historyDates(node(null, '0')), { claimed_at: unknown, observed_at: epoch })
  assert.deepEqual(historyDates(node('0', null)), { claimed_at: epoch, observed_at: unknown })
})

test('an earlier observation and a later claim keep their own decimal strings and UTC dates', () => {
  assert.deepEqual(historyDates(node('00086400', '1')), {
    claimed_at: { state: 'known', seconds: '00086400', iso: '1970-01-02T00:00:00.000Z' },
    observed_at: { state: 'known', seconds: '1', iso: '1970-01-01T00:00:01.000Z' },
  })
})

test('the last representable second has an ISO date, the next retains only seconds', () => {
  assert.deepEqual(historyDates(node('8640000000000', '8640000000001')), {
    claimed_at: { state: 'known', seconds: '8640000000000', iso: '+275760-09-13T00:00:00.000Z' },
    observed_at: { state: 'out-of-range', seconds: '8640000000001' },
  })
})

test('adjacent timestamps beyond safe integer precision remain distinct', () => {
  assert.deepEqual(historyDates(node('9007199254740992', '9007199254740993')), {
    claimed_at: { state: 'out-of-range', seconds: '9007199254740992' },
    observed_at: { state: 'out-of-range', seconds: '9007199254740993' },
  })
})

test('both clocks reject malformed values before conversion', () => {
  for (const value of ['', ' 1', '1\n', '-1', '+0', '1.5', '1e3', '0x10', '１２', 0, undefined]) {
    assert.throws(() => historyDates(node(value, '0')), RangeError)
    assert.throws(() => historyDates(node('0', value)), RangeError)
  }
})
