import { useEffect, useState } from 'react'
import { useBilingualText } from './language'
import { Picker, TextField } from './controls'
import { SourceLinks } from './collections'
import { readPassage, type Passage, type readManifest } from './data'
import { fixedRoute, shareText } from './links'
import { formatCompareRoute, type CompareRoute, type Passage as PassageIds } from './compare-links'
import { CompareSplit } from './compare-split'
import type { CompareRun } from './compare-text'
import type { CompareRequest, CompareResult } from './compare-view'
import { InlineDiff } from './inline-diff'
import './compare-picker.css'

type Comparison = { route: CompareRoute, left: Passage, right: Passage }

function ids(passage: Passage): PassageIds {
  return [passage.cid, passage.data.doc_id, passage.revision.id, passage.selected.block_id]
}

export async function loadComparison(route: CompareRoute, manifest: Awaited<ReturnType<typeof readManifest>>): Promise<Comparison> {
  const [left, right] = await Promise.all([
    readPassage(fixedRoute(...route.left), manifest),
    readPassage(fixedRoute(...route.right), manifest),
  ])
  return { route, left, right }
}

export function CompareEntry({ passage }: { passage: Passage }) {
  const t = useBilingualText()
  const pinned = ids(passage)
  return <p className="compare-entry"><a href={formatCompareRoute({
    left: pinned, right: pinned, mode: 'split', punct: 'keep',
  })}>{t('比較修訂版本', 'Compare revisions')}</a></p>
}

function Side({ side, passage, onPick }: {
  side: 'left' | 'right', passage: Passage, onPick: (revision: string) => void
}) {
  const t = useBilingualText()
  const label = side === 'left' ? t('左側', 'Left') : t('右側', 'Right')
  const pickerLabel = side === 'left' ? t('左側修訂版本', 'Left revision') : t('右側修訂版本', 'Right revision')
  const originalLink = side === 'left' ? t('閱讀左側版本', 'Read left revision') : t('閱讀右側版本', 'Read right revision')
  const pickerId = 'compare-' + side + '-revision'
  const { revision, source, transcription } = passage
  return <section className="compare-side" data-compare-side={side} data-revision={revision.id} aria-label={label}>
    <h2>{label}</h2>
    <label htmlFor={pickerId}>{pickerLabel}</label>
    <Picker id={pickerId} value={revision.id} choices={passage.versions.map(item => ({
      value: item.id,
      label: item.label + ' · ' + (item.git_subject ? item.git_subject + ' · ' : '') + item.id,
    }))} onPick={onPick}/>
    <p className="compare-source">{source.label}{revision.git_subject && ' · ' + revision.git_subject}</p>
    <code className="revision-id">{revision.id}</code>
    <p><a href={passage.pinned}>{originalLink}</a></p>
    {transcription ? <p>{transcription.credit} {transcription.transcription} · {transcription.rights} <SourceLinks source={transcription}/></p> :
      <p>{source.origin} · {source.rights}</p>}
    <pre data-original>{passage.selected.content}</pre>
  </section>
}

export function ComparePicker({ comparison }: { comparison: Comparison }) {
  const t = useBilingualText()
  const { route, left, right } = comparison
  const fragment = formatCompareRoute(route)
  const shared = shareText(fragment, new URL(location.href))
  const [copied, setCopied] = useState('')
  const [manual, setManual] = useState('')
  function open(next: CompareRoute) {
    setCopied('')
    setManual('')
    location.hash = formatCompareRoute(next)
  }
  function pick(side: 'left' | 'right', revision: string) {
    const [collection, document, , block] = route[side]
    open({ ...route, [side]: [collection, document, revision, block] })
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(shared)
      setCopied(shared)
    } catch {
      setManual(shared)
    }
  }
  return <main className="comparison">
    <div className="compare-controls">
      <h1>{t('比較修訂版本', 'Compare revisions')}</h1>
      <label htmlFor="compare-mode">{t('比較模式', 'Comparison mode')}</label>
      <Picker id="compare-mode" value={route.mode} choices={[
        { value: 'split', label: t('並排', 'Split') }, { value: 'inline', label: t('行內', 'Inline') },
      ]} onPick={mode => open({ ...route, mode: mode === 'inline' ? 'inline' : 'split' })}/>
      <label htmlFor="compare-punct">{t('標點設定', 'Punctuation')}</label>
      <Picker id="compare-punct" value={route.punct} choices={[
        { value: 'keep', label: t('保留', 'Keep') }, { value: 'ignore', label: t('忽略', 'Ignore') },
      ]} onPick={punct => open({ ...route, punct: punct === 'ignore' ? 'ignore' : 'keep' })}/>
      <button type="button" onClick={copy}>{copied === shared
        ? t('已複製連結', 'Link copied') : t('複製比較連結', 'Copy comparison link')}</button>
      {manual === shared && <label>{t('請手動複製比較連結', 'Copy this comparison link manually')}
        <TextField readOnly value={shared} onFocus={event => event.target.select()}/>
      </label>}
    </div>
    <div className="compare-sides">
      <Side side="left" passage={left} onPick={revision => pick('left', revision)}/>
      <Side side="right" passage={right} onPick={revision => pick('right', revision)}/>
    </div>
    <CompareView key={fragment} {...comparison}/>
  </main>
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

function CompareView({ left, right, route }: Comparison) {
  const t = useBilingualText()
  const [result, setResult] = useState<CompareResult | 'error'>()

  // Large protocol revisions can take seconds. Changing a pin or setting
  // unmounts this keyed view and cancels its work, even mid-comparison.
  useEffect(() => {
    const worker = new Worker(new URL('./compare-view.tsx', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<CompareResult>) => {
      worker.terminate()
      setResult(data)
    }
    worker.onerror = () => {
      worker.terminate()
      setResult('error')
    }
    worker.postMessage({
      left: left.selected, right: right.selected, punct: route.punct,
      sameDocument: left.cid === right.cid && left.data.doc_id === right.data.doc_id,
    } satisfies CompareRequest)
    return () => worker.terminate()
  }, [left, right, route.punct])

  if (!result) return <p role="status">{t('正在比較段落…', 'Comparing passages…')}</p>
  if (result === 'error') return <p role="alert">{t('無法比較段落。', 'Could not compare passages.')}</p>
  const { rows, runs } = result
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
