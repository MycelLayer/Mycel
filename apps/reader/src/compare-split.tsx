import { useId } from 'react'
import type { AlignedBlock } from './compare-blocks'
import './compare-split.css'

type Entry = {
  readonly block: { readonly block_id: string, readonly content: string }
}

interface CompareSplitProps {
  /** Rows from alignBlocks, in reading order. A null side has no counterpart. */
  readonly rows: readonly Readonly<AlignedBlock<Entry, Entry>>[]
  /** Localized source names and the message to show for an absent passage. */
  readonly labels: Readonly<{ left: string, right: string, missing: string }>
}

function Passage({ entry, source, missing }: {
  entry: Entry | null
  source: string
  missing: string
}) {
  const id = useId()
  return <figure aria-labelledby={id}>
    <figcaption id={id}>{source}</figcaption>
    {entry === null
      ? <em>{missing}</em>
      : <div className="compare-split-text">{entry.block.content}</div>}
  </figure>
}

export function CompareSplit({ rows, labels }: CompareSplitProps) {
  return <ol className="compare-split">
    {rows.map(({ left, right }) => {
      const key = left === null ? 'right:' + right.block.block_id : 'left:' + left.block.block_id
      return <li key={key}>
        <Passage entry={left} source={labels.left} missing={labels.missing} />
        <Passage entry={right} source={labels.right} missing={labels.missing} />
      </li>
    })}
  </ol>
}
