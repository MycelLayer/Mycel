import { fixedRoute, shareText } from './links'

/**
 * Join the source label, verbatim quotation, revision ID and pinned link
 * with LF. The quotation can itself contain line breaks.
 */
export function citationText(
  label: string,
  quote: string,
  passage: readonly [collection: string, document: string, revision: string, block: string],
  page: URL,
): string {
  if (!label.trim()) throw new RangeError('Missing source label')
  if (passage.length !== 4 || Array.from(passage).some(id => typeof id !== 'string' || !id)) {
    throw new RangeError('Expected four passage IDs')
  }
  return [label, quote, passage[2], shareText(fixedRoute(...passage), page)].join('\n')
}
