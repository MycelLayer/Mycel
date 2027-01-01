import { useText, useBilingualText, Language, LanguageSwitch } from './language'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { checkPassage, collectionIndex, readManifest, readPassage, ReaderError, type CollectionIndex, type Passage } from './data'
import { Collections, SourceLinks } from './collections'
import { RevisionPicker } from './revision'
import { BlockReader } from './blocks'
import { atLine, splitLocation } from './links'
import { PassageLink } from './passage-links'
import { CompareEntry, ComparePicker, loadComparison } from './compare-picker'
import { parseCompareRoute } from './compare-links'
import './reader.css'
import './collections.css'
import { ThemeSwitch } from './theme'

function Edition({ passage, line }: { passage: Passage, line: number }) {
  const t = useText()
  const { selected, data, source, pinned, revision, versions, profiles, decision } = passage
  const citation = atLine(pinned, line)
  const commit = revision.git_commit
  const edition = passage.transcription
  const position = versions.findIndex(item => item.id === revision.id)
  const [status, setStatus] = useState('idle')
  const [message, setMessage] = useState('在瀏覽器中檢查簽章並重播修訂。')
  async function verify() {
    setStatus('checking')
    setMessage('正在驗證簽章與文字…')
    try {
      await checkPassage(passage)
      setStatus('passed')
      setMessage('簽章有效，重播文字與狀態雜湊相符。')
    } catch (error) {
      setStatus('failed')
      setMessage(error instanceof ReaderError ? error.message : '無法驗證這個版本，請檢查資料或重試。')
    }
  }

  const actions = <><PassageLink key={citation} citation={citation} block={selected.block_id}/><CompareEntry passage={passage}/></>
  return <main className={commit ? 'protocol' : undefined}>
    {commit ? <section>
      <div className="folio"><span>{t('協定歷史')}　/　{revision.git_path}</span>
        <span>{position + 1} / {versions.length}</span>
      </div>
      <h1>Mycel Protocol</h1>
      <RevisionPicker passage={passage}/>
      {actions}
      <BlockReader passage={passage} line={line}/>
    </section> : edition ? <section className="chapter">
      <div className="folio"><span>{t('道德經　/　第一章')}</span><span>{t('數位轉錄')}</span></div>
      <RevisionPicker passage={passage}/>
      <h1>{edition.label}</h1>
      <BlockReader passage={passage} line={line}/>
      {actions}
    </section> : <section className="sample">
      <div className="folio"><span>{t('測試文集　/　虛構地名')}</span><span>{t('共用修訂史')}</span></div>
      <nav className="groups" aria-label={t('虛構團體')}>
        <a href={versions[0].route} aria-current={!decision && position === 0 ? 'page' : undefined}>{t('共同原稿')}</a>
        {profiles.map(p => <a key={p.id} href={p.route}
          aria-current={p.id === decision?.profile_id ? 'page' : undefined}>{p.label}</a>)}
      </nav>
      <RevisionPicker passage={passage}/>
      <article>
        <small>{decision ? decision.label + t(' 的選擇') : t('固定版本')}</small>
        <BlockReader passage={passage} line={line}/>
        {decision ? <p>{decision.rules}<br/>{decision.reason}</p> :
          <p>{t('這是虛構地名範例。選擇校讀社，比較兩組對同一份原稿的修訂。')}</p>}
      </article>
      {actions}
    </section>}
    <aside>
      <h2>{t('版本資訊')}</h2>
      <dl>
        <dt>{t('來源')}</dt><dd>{source.origin}{!edition && ' · ' + source.rights}</dd>
        {edition && <>
          <dt>{t('轉錄與署名')}</dt>
          <dd>{edition.credit} {edition.transcription}</dd>
          <dd><SourceLinks source={edition}/></dd>
          <dt>{t('再利用')}</dt><dd>{edition.rights}</dd>
        </>}
        {commit && <>
          <dt>{t('Git 提交')}</dt>
          <dd><a href={'https://github.com/MycelLayer/Mycel/blob/' + commit + '/' + revision.git_path}>
            <code>{commit}</code></a></dd>
          <dd>{revision.git_subject}</dd>
        </>}
        <dt>{t('狀態雜湊')}</dt><dd><code>{data.state_hash}</code></dd>
      </dl>
      <button className="verify" disabled={status === 'checking'} onClick={verify}>
        {status === 'checking' ? t('驗證中…') : status === 'idle' ? t('驗證此版本') : t('重新驗證')}
      </button>
      <p role="status" data-state={status}>{t(message)}</p>
      {edition && <p>{t('簽章可驗證匯入的轉錄與來源紀錄，無法證明古籍真偽。')}</p>}
      {decision && <p>{t('此處驗證修訂與文字。團體選擇由匯出時的 Core 計算。')}</p>}
      {commit && <p>{t('簽章來自 Mycel 匯入程序，無法證明原始 Git 作者的身分。')}</p>}
    </aside>
  </main>
}

function Reader() {
  const t = useText()
  const [passage, setPassage] = useState<Passage>()
  const [comparison, setComparison] = useState<Awaited<ReturnType<typeof loadComparison>>>()
  const comparisonFocus = useRef('')
  const comparisonTitle = useBilingualText()('比較修訂版本', 'Compare revisions')
  const [line, setLine] = useState(0)
  const [catalog, setCatalog] = useState<CollectionIndex>()
  const [error, setError] = useState('')
  useEffect(() => {
    let current = 0
    let loaded: Passage | undefined
    // All fragment changes in this tab resolve against the same published dataset.
    const manifest = readManifest()
    async function load() {
      const request = ++current
      const fragment = location.hash
      const compare = fragment.startsWith('#/compare/')
      const focused = document.activeElement
      comparisonFocus.current = compare && focused instanceof HTMLSelectElement &&
        focused.id.startsWith('compare-') ? focused.id : ''
      setComparison(undefined)
      const parsed = compare ? undefined : splitLocation(fragment)
      const hash = parsed?.hash ?? ''
      const sameView = loaded?.blocks.some(item => item.route === hash)
      if (loaded?.route !== hash && !sameView) setPassage(undefined)
      setCatalog(undefined)
      setError('')
      try {
        const data = await manifest
        if (current !== request) return
        if (compare) {
          loaded = undefined
          const route = parseCompareRoute(fragment)
          if (!route) throw new ReaderError('段落連結無效。')
          const item = await loadComparison(route, data)
          if (current !== request) return
          setComparison(item)
          if (!comparisonFocus.current) window.scrollTo(0, 0)
          return
        }
        if (!parsed) throw new ReaderError('段落位置無效。')
        const { line } = parsed
        if (!hash) {
          loaded = undefined
          setCatalog(collectionIndex(data))
          window.scrollTo(0, 0)
          return
        }
        const item = loaded?.route === hash ? loaded : await readPassage(hash, data, sameView ? loaded?.data : undefined)
        if (current !== request) return
        if (line && !item.stops.some(stop => stop.line === line)) {
          throw new ReaderError('這個版本找不到指定的章節或段落。')
        }
        if (hash !== item.route) history.replaceState(null, '', item.route)
        if (loaded?.data !== item.data) window.scrollTo(0, 0)
        loaded = item
        setLine(line)
        setPassage(item)
      } catch (cause) {
        if (current !== request) return
        setPassage(undefined)
        setComparison(undefined)
        setError(cause instanceof ReaderError ? cause.message : '無法讀取文集或段落。')
      }
    }
    void load()
    window.addEventListener('hashchange', load)
    return () => { current++; window.removeEventListener('hashchange', load) }
  }, [])
  useEffect(() => {
    const title = comparison ? comparisonTitle : catalog ? t('文集目錄') : passage?.transcription?.label ??
      (passage?.revision.git_commit ? t('協定歷史') : passage ? t('地名') : '')
    document.title = title ? 'Mycel Reader · ' + title : 'Mycel Reader'
  }, [catalog, passage, comparison, comparisonTitle, t])
  useEffect(() => {
    if (comparison && comparisonFocus.current && document.activeElement === document.body) {
      document.getElementById(comparisonFocus.current)?.focus({ preventScroll: true })
    }
  }, [comparison])

  return <>
    <header>
      <a href={import.meta.env.BASE_URL}>
        <svg aria-hidden="true" viewBox="0 0 36 36" width="36" height="36">
          <path d="M18 31V16M18 24L6 12M18 24L30 12" stroke="currentColor" strokeWidth="2" fill="none"/>
          <circle cx="6" cy="12" r="4"/><circle cx="30" cy="12" r="4"/><circle cx="18" cy="8" r="5"/>
        </svg>Mycel <span>Reader</span>
      </a>
      <nav aria-label={t('文集')}>
        <a href={import.meta.env.BASE_URL} aria-current={catalog ? 'page' : undefined}>{t('文集目錄')}</a>
        <a href="#/daodejing" aria-current={passage?.cid === 'daodejing' ? 'page' : undefined}>{t('道德經')}</a>
        <a href="#/protocol" aria-current={passage?.cid === 'protocol' ? 'page' : undefined}>{t('協定歷史')}</a>
        <a href="#/demo" aria-current={passage?.cid === 'demo' ? 'page' : undefined}>{t('測試文集')}</a>
      </nav>
      <ThemeSwitch/>
      <LanguageSwitch/>
    </header>
    {catalog ? <Collections catalog={catalog}/> : comparison ? <ComparePicker comparison={comparison}/> : passage ? <Edition key={passage.data.revision_id} passage={passage} line={line}/> :
      error ? <p role="alert">{t(error)} <a href={location.hash ? '#' : import.meta.env.BASE_URL}>{t('返回文集目錄')}</a></p> :
      <p>{t('讀取中…')}</p>}
  </>
}

createRoot(document.getElementById('root')!).render(<Language><Reader/></Language>)
