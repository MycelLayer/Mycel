import { useState } from 'react'
import { useBilingualText } from './language'
import { Picker, TextField } from './controls'
import { SourceLinks } from './collections'
import { readPassage, type Passage, type readManifest } from './data'
import { fixedRoute, shareText } from './links'
import { formatCompareRoute, type CompareRoute, type Passage as PassageIds } from './compare-links'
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
      <p>{t('保留兩側原文。比較模式與標點設定會一同儲存，差異呈現尚未實作。',
        'Both originals are preserved. Mode and punctuation settings are saved; rendering differences is not yet implemented.')}</p>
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
  </main>
}
