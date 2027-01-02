import type { HistoryNode } from './history-rows'

export type HistoryDate =
  | { state: 'unknown' }
  | { state: 'out-of-range', seconds: string }
  | { state: 'known', seconds: string, iso: string }

function historyDate(seconds: string | null): HistoryDate {
  if (seconds === null) return { state: 'unknown' }
  if (typeof seconds !== 'string' || !/^[0-9]+$/.test(seconds)) {
    throw new RangeError('Expected decimal Unix seconds or null')
  }

  // Date supports up to 100 million days. Only convert to Number inside that range.
  const value = BigInt(seconds)
  if (value > 8_640_000_000_000n) return { state: 'out-of-range', seconds }
  return { state: 'known', seconds, iso: new Date(Number(value) * 1000).toISOString() }
}

/** Keep the two clocks from Reader API §3 independent, even when their order conflicts. */
export function historyDates(node: HistoryNode) {
  return {
    claimed_at: historyDate(node.claimed_at),
    observed_at: historyDate(node.observed_at),
  }
}
