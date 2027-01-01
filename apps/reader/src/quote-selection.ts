import { reconstructQuote, type QuoteRange } from './quote-ranges'

export interface QuoteRevision {
  readonly doc_id: string
  readonly revision_id: string
  readonly source_id: string
}

type PinnedView = Parameters<typeof reconstructQuote>[0] & { readonly dataset?: string }

/** Bind the exact slices from a pinned view to the revision's collection-local source (Reader API §5). */
export function buildQuoteSelection(
  dataset: string,
  collectionId: string,
  revision: QuoteRevision,
  view: PinnedView,
  ranges: readonly QuoteRange[],
) {
  if (!dataset || !collectionId || !revision.source_id) {
    throw new RangeError('Missing dataset, collection or source ID')
  }
  if ((view.dataset !== undefined && view.dataset !== dataset) ||
      view.doc_id !== revision.doc_id || view.revision_id !== revision.revision_id) {
    throw new RangeError('View does not match the requested revision')
  }

  return {
    schema: 1 as const,
    dataset,
    collection_id: collectionId,
    source_id: revision.source_id,
    ...reconstructQuote(view, ranges),
  }
}
