import { useText } from './language'
import { TextField } from './controls'
import { useState } from 'react'
import { pastedRoute, shareText } from './links'
import './passage-links.css'

export function PassageLink({ citation, block }: { citation: string, block: string }) {
  const t = useText()
  const [result, setResult] = useState<'idle' | 'copied' | 'manual'>('idle')
  const value = shareText(citation, new URL(location.href))
  const portable = value === citation
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setResult('copied')
    } catch {
      setResult('manual')
    }
  }

  return <div className="actions">
    <a href={citation}><code>{block}</code> {t('固定連結')}</a>
    <button onClick={copy}>{result === 'copied' ? t('已複製連結') : t('複製段落連結')}</button>
    {result === 'manual' && <label className="manual-copy">
      {t('瀏覽器無法自動複製，請手動複製下方連結。')}
      <TextField readOnly autoFocus value={value} onFocus={event => event.target.select()}
        onClick={event => event.currentTarget.select()}/>
    </label>}
    {portable && <p className="link-help">{t('離線分享只複製段落位置。請在文集目錄選「開啟段落連結」貼上。')}</p>}
  </div>
}

export function OpenPassage() {
  const t = useText()
  const [open, setOpen] = useState(false)
  const [invalid, setInvalid] = useState(false)
  return <>
    <div className="catalog-heading">
      <h1>{t('文集目錄')}</h1>
      <button aria-expanded={open} onClick={() => { setOpen(!open); setInvalid(false) }}>
        {open ? t('收起') : t('開啟段落連結')}
      </button>
    </div>
    {open && <form className="open-passage" onSubmit={event => {
      event.preventDefault()
      const route = pastedRoute(String(new FormData(event.currentTarget).get('passage')))
      if (route) location.hash = route
      else setInvalid(true)
    }}>
      <label htmlFor="passage">{t('貼上完整網址或以 #/read/ 開頭的段落位置')}</label>
      <div>
        <TextField name="passage" id="passage" autoFocus autoComplete="off" spellCheck={false}
          autoCapitalize="none" placeholder="#/read/…" aria-invalid={invalid}
          onChange={() => setInvalid(false)}/>
        <button type="submit">{t('開啟')}</button>
      </div>
      {invalid ? <p role="alert">{t('連結格式不符。請在閱讀頁選「複製段落連結」後再貼上。')}</p> :
        <p>{t('只在此閱讀器中查找指定版本與段落，不會前往貼上的網站。')}</p>}
    </form>}
  </>
}
