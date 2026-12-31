import { useText } from './language'
import { Picker, TextField } from './controls'
import { useState } from 'react'
import type { Passage } from './data'

export function RevisionPicker({ passage }: { passage: Passage }) {
  const t = useText()
  const { revision, versions, pinned, data, cid } = passage
  const protocol = cid === 'protocol'
  const position = versions.findIndex(item => item.id === revision.id)
  const selectId = protocol ? 'version' : 'edition'
  const [copy, setCopy] = useState('複製識別碼')
  const [error, setError] = useState('')
  const [search, setSearch] = useState(false)

  async function copyId() {
    try {
      await navigator.clipboard.writeText(data.revision_id)
      setCopy('已複製識別碼')
    } catch {
      setCopy('請手動複製識別碼')
    }
  }

  function openId(value: string) {
    const matches = versions.filter(item => item.id === value.trim())
    if (matches.length !== 1) {
      setError('本文件查無唯一對應的修訂，請輸入含 rev: 的完整識別碼。')
      return
    }
    setSearch(false)
    location.hash = matches[0].route
  }

  return <div className="revisions">
    {cid !== 'demo' && <>
      <div className="revision-bar">
        <label htmlFor={selectId}>{protocol ? t('選擇修訂版本') : t('選擇底本')}</label>
        {protocol && <>
          <button disabled={position === 0}
            onClick={() => { location.hash = versions[position - 1].route }}>{t('上一版')}</button>
          <button disabled={position === versions.length - 1}
            onClick={() => { location.hash = versions[position + 1].route }}>{t('下一版')}</button>
        </>}
      </div>
      <Picker id={selectId} value={pinned} onPick={route => { location.hash = route }}
        choices={(protocol ? versions.slice().reverse() : versions).map(item => ({
          value: item.route,
          label: protocol ? item.id.slice(0, 12) + ' · ' + item.git_subject : item.label,
        }))}/>
    </>}
    <div className="revision-bar">
      <strong>{t('修訂識別碼')}</strong>
      <button onClick={copyId}>{t(copy)}</button>
      <button aria-expanded={search} onClick={() => { setSearch(!search); setError('') }}>
        {search ? t('收起查找') : t('查找版本')}
      </button>
    </div>
    <code className="revision-id">{data.revision_id}</code>
    {search && <form onSubmit={event => {
      event.preventDefault()
      openId(String(new FormData(event.currentTarget).get('revision')))
    }}>
      <label htmlFor="revision-search">{t('輸入本文件的完整修訂識別碼')}</label>
      <div className="revision-search">
        <TextField id="revision-search" autoFocus name="revision" placeholder="rev:…" spellCheck={false}
          autoComplete="off" autoCapitalize="none" onChange={() => setError('')}/>
        <button type="submit">{t('開啟')}</button>
      </div>
      {error && <p role="alert">{t(error)}</p>}
    </form>}
  </div>
}
