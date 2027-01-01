import { formatCompareRoute, type CompareMode, type ComparePunctuation, type Passage } from './compare-links'

export interface HistorySelection {
  readonly revisionId?: string | null
  readonly blockId?: string | null
}

export interface HistoryComparison {
  readonly collectionId: string
  readonly documentId: string
  readonly revisionIds: readonly string[]
  readonly left?: HistorySelection | null
  readonly right?: HistorySelection | null
  readonly mode: CompareMode
  readonly punct: ComparePunctuation
}

/**
 * Format two explicitly selected history passages in their given order.
 * The revision list is membership only; it does not supply a default.
 * Incomplete or unlisted selections throw RangeError. Block existence is
 * resolved by the Reader when opening the resulting pinned links.
 */
export function formatHistoryComparison(input: HistoryComparison): string {
  const { collectionId, documentId, revisionIds, left, right, mode, punct } = input

  function passage(selection: HistorySelection | null | undefined): Passage {
    if (!selection?.revisionId || !revisionIds.includes(selection.revisionId) || !selection.blockId) {
      throw new RangeError('A listed revision and explicit block are required')
    }
    return [collectionId, documentId, selection.revisionId, selection.blockId]
  }

  return formatCompareRoute({ left: passage(left), right: passage(right), mode, punct })
}
