import { useMemo } from 'react'
import { alignBlocks } from './compare-blocks'
import type { CompareRoute } from './compare-links'
import { CompareSplit } from './compare-split'
import { compareText, type CompareRun } from './compare-text'
import type { Passage } from './data'
import { InlineDiff } from './inline-diff'
import { useBilingualText } from './language'

function compare(left: Passage, right: Passage, punct: CompareRoute['punct']) {
  // Each pin selects one block. Block IDs are local to a document.
  const a = { block: left.selected }, b = { block: right.selected }
  const sameDocument = left.cid === right.cid && left.data.doc_id === right.data.doc_id
  const rows = sameDocument ? alignBlocks([a], [b]) : [{ left: a, right: null }, { left: null, right: b }]
  const pair = rows.find(row => row.left && row.right)
  const runs = pair?.left && pair.right
    ? compareText(pair.left.block.content, pair.right.block.content, punct) : undefined
  return { rows, runs }
}

// CompareSplit takes plain strings. For a changed pair, mark the original
// slices on their own sides, including ignored punctuation on equal runs.
function Reading({ side, label, runs }: {
  side: 'left' | 'right', label: string, runs: CompareRun[]
}) {
  const Change = side === 'left' ? 'del' : 'ins'
  return <figure aria-label={label}>
    <figcaption>{label}</figcaption>
    <div className="compare-split-text">{runs.map(run => {
      const { text, start } = run[side]
      if (!text || run.kind === 'equal') return text
      return <Change key={start}>{text}</Change>
    })}</div>
  </figure>
}

export function CompareView({ left, right, route }: { left: Passage, right: Passage, route: CompareRoute }) {
  const t = useBilingualText()
  const { rows, runs } = useMemo(() => compare(left, right, route.punct), [left, right, route.punct])
  const source = (passage: Passage) => [passage.source.label, passage.revision.git_subject].filter(Boolean).join(' · ')
  const labels = {
    left: t('左側', 'Left') + ' · ' + source(left),
    right: t('右側', 'Right') + ' · ' + source(right),
    missing: t('無對應段落', 'No matching passage'),
  }
  const changed = runs?.some(run => run.kind !== 'equal')
  return <section className="compare-result">
    <h2>{t('差異', 'Differences')}</h2>
    {runs && !changed && <p>{t('目前設定下沒有差異。', 'No differences with these settings.')}</p>}
    {runs && route.mode === 'inline' ? <>
      <p>{labels.left} → {labels.right}</p>
      <InlineDiff runs={runs} labels={{ insert: t('新增', 'Insertion'), delete: t('刪除', 'Deletion') }}
        navigation={{
          previous: t('上一處差異', 'Previous difference'), next: t('下一處差異', 'Next difference'),
          position: (i, total) => t(`第 ${i} 處，共 ${total} 處`, `Difference ${i} of ${total}`),
        }}/>
    </> : runs && changed ? <ol className="compare-split">
      <li>
        <Reading side="left" label={labels.left} runs={runs}/>
        <Reading side="right" label={labels.right} runs={runs}/>
      </li>
    </ol> : <CompareSplit rows={rows} labels={labels}/>}
  </section>
}
