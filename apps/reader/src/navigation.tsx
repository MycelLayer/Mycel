import { useText, passageTitle } from './language'
import { Picker } from './controls'
import { atLine } from './links'
import { useLayoutEffect, useRef } from 'react'
import type { Passage } from './data'

export function ReadingText({ passage, line }: { passage: Passage, line: number }) {
  const t = useText()
  const { stops, selected, pinned, transcription } = passage
  const active = stops.findIndex(stop => stop.line === line)
  const target = useRef<HTMLSpanElement>(null)
  const panel = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const el = target.current
    if (!el) return
    const page = el.parentElement!
    const align = () => { page.scrollTop = line ? el.offsetTop - 12 : 0 }
    if (!transcription) align()
    if (!line) return
    const title = el.querySelector('.stop-title')!
    const box = title.getBoundingClientRect()
    if (box.bottom > innerHeight || box.top < 0) {
      const nav = panel.current!
      if (box.bottom - nav.getBoundingClientRect().top + 24 <= innerHeight) {
        nav.scrollIntoView({ block: 'start' })
      } else {
        title.scrollIntoView({ block: 'center' })
      }
    }
    if (transcription) return
    // Keep a pinned heading in view on reflow, unless the reader scrolled away.
    let width = page.clientWidth
    let pinned = true
    function onScroll() {
      if (page.clientWidth !== width) return
      const top = title.getBoundingClientRect().top - page.getBoundingClientRect().top
      pinned = top >= 0 && top < page.clientHeight
    }
    const observer = new ResizeObserver(() => {
      if (width === page.clientWidth) return
      width = page.clientWidth
      if (pinned) align()
    })
    observer.observe(page)
    page.addEventListener('scroll', onScroll)
    return () => {
      observer.disconnect()
      page.removeEventListener('scroll', onScroll)
    }
  }, [line, transcription])

  const text = selected.content
  const protocol = !transcription
  const Body = protocol ? 'pre' : 'p'
  const sections = stops.map((stop, index) => ({ ...stop, index })).filter(stop => stop.level === 2)
  const chapter = sections.filter(stop => stop.index <= active).length - 1
  const begin = sections[chapter]?.index ?? 0
  const end = sections[chapter + 1]?.index ?? stops.length
  function jump(index: number) {
    location.hash = index < 0 ? pinned : atLine(pinned, stops[index].line)
  }
  const label = protocol ? t('規格目錄') : t('第一章段落')
  return <>
    <nav className="outline" aria-label={label} ref={panel}>
      <div className="outline-bar">
        <strong>{label}</strong>
        <button disabled={active < 0} onClick={() => jump(-1)}>{t('回到開頭')}</button>
        <button disabled={active <= 0} onClick={() => jump(active - 1)}>{protocol ? t('上一節') : t('上一段')}</button>
        <button disabled={active + 1 >= stops.length} onClick={() => jump(active + 1)}>{protocol ? t('下一節') : t('下一段')}</button>
      </div>
      <Picker label={protocol ? t('選擇章節') : t('選擇段落')} value={sections[chapter]?.index ?? -1}
        onPick={value => jump(Number(value))}
        choices={[
          { value: -1, label: protocol ? t('全文開頭') : t('第一章全文') },
          ...sections.map(s => ({ value: s.index, label: protocol ? s.title : passageTitle(s.title, t) })),
        ]}/>
      {protocol && <Picker label={t('選擇小節')} disabled={chapter < 0 || end === begin + 1}
        value={active} onPick={value => jump(Number(value))}
        choices={[
          { value: chapter < 0 ? -1 : begin,
            label: chapter < 0 ? t('請先選擇章節') : end === begin + 1 ? t('本章沒有小節') : t('本章開頭') },
          ...stops.slice(begin + 1, end).map((s, i) => ({
            value: begin + i + 1, label: '　'.repeat(s.level - 3) + s.title,
          })),
        ]}/>}
    </nav>
    <Body data-block={selected.block_id} tabIndex={0} className="reading-text">
      <span ref={line === 0 ? target : null}>{text.slice(0, stops[0]?.offset)}</span>
      {stops.map((stop, i) => {
        const part = text.slice(stop.offset, stops[i + 1]?.offset)
        const boundary = part.indexOf('\n')
        const split = boundary < 0 ? part.length : boundary
        return <span key={stop.line} ref={i === active ? target : null} data-line={stop.line}
          aria-current={i === active ? 'location' : undefined}>
          <span className="stop-title">{part.slice(0, split)}</span>{part.slice(split)}
        </span>
      })}
    </Body>
  </>
}
