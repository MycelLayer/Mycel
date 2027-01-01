import type { CompareRun } from './compare-text'
import './inline-diff.css'

interface InlineDiffProps {
  readonly runs: readonly CompareRun[]
  /** Localized change names announced before each changed span. */
  readonly labels: Readonly<{ insert: string, delete: string }>
}

/**
 * Joining the data-left or data-right values recovers either original text.
 * For equal spans, show the right reading unless only the left has punctuation.
 * Use the original slices directly: the offsets count scalars, not UTF-16 units.
 */
export function InlineDiff({ runs, labels }: InlineDiffProps) {
  return <span className="inline-diff">{runs.map(({ kind, left, right }) => {
    const key = `${left.start}:${right.start}`
    const source = { 'data-left': left.text, 'data-right': right.text }
    if (kind === 'equal') {
      const text = left.ignored.length && !right.ignored.length ? left.text : right.text
      return <span key={key} {...source}>{text}</span>
    }

    const Change = kind === 'insert' ? 'ins' : 'del'
    return <Change key={key} {...source}>
      <span className="inline-diff-label">{labels[kind]} </span>
      <span className="inline-diff-sign" aria-hidden="true">{kind === 'insert' ? '+' : '−'}</span>
      {kind === 'insert' ? right.text : left.text}
    </Change>
  })}</span>
}
