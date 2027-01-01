import { useId } from 'react'
import { useCompareNavigation } from './compare-navigation'
import type { CompareRun } from './compare-text'
import './inline-diff.css'

interface InlineDiffProps {
  readonly runs: readonly CompareRun[]
  /** Localized change names announced before each changed span. */
  readonly labels: Readonly<{ insert: string, delete: string }>
  /** Supply localized controls to enable navigation. A new runs array resets the position. */
  readonly navigation?: Readonly<{
    previous: string
    next: string
    position: (current: number, total: number) => string
  }>
}

/**
 * Joining the data-left or data-right values recovers either original text.
 * For equal spans, show the right reading unless only the left has punctuation.
 * Use the original slices directly: the offsets count scalars, not UTF-16 units.
 */
export function InlineDiff({ runs, labels, navigation }: InlineDiffProps) {
  const statusId = useId()
  const { current, total, move, target, activeIndex } = useCompareNavigation(navigation ? runs : undefined)
  const text = <span className="inline-diff">{runs.map(({ kind, left, right }, index) => {
    const key = `${left.start}:${right.start}`
    const source = { 'data-left': left.text, 'data-right': right.text }
    if (kind === 'equal') {
      const text = left.ignored.length && !right.ignored.length ? left.text : right.text
      return <span key={key} {...source}>{text}</span>
    }

    const Change = kind === 'insert' ? 'ins' : 'del'
    const active = index === activeIndex
    return <Change key={key} {...source} ref={active ? target : undefined}
      tabIndex={active ? -1 : undefined} aria-describedby={active ? statusId : undefined}>
      <span className="inline-diff-label">{labels[kind]} </span>
      <span className="inline-diff-sign" aria-hidden="true">{kind === 'insert' ? '+' : '−'}</span>
      {kind === 'insert' ? right.text : left.text}
    </Change>
  })}</span>
  if (!navigation || !total) return text
  return <>
    <span className="inline-diff-controls">
      <button type="button" onClick={() => move(-1)}>{navigation.previous}</button>
      <span id={statusId} role="status" aria-atomic="true">{navigation.position(current, total)}</span>
      <button type="button" onClick={() => move(1)}>{navigation.next}</button>
    </span>
    {text}
  </>
}
