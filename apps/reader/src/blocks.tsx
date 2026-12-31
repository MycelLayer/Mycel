import { useText } from './language'
import { useLayoutEffect, useRef } from 'react'
import type { Passage } from './data'
import { ReadingText } from './navigation'
import './blocks.css'

const headingTags = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const
const labels = new Map([
  ['title', '篇名'], ['heading', '標題'], ['paragraph', '段落'], ['quote', '引文'],
  ['verse', '詩行'], ['list', '清單'], ['annotation', '註解'], ['metadata', '後設資料'],
])

export function BlockReader({ passage, line }: { passage: Passage, line: number }) {
  const t = useText()
  const { blocks, selected, stops, cid } = passage
  const current = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = current.current
    if (!el || line) return
    const box = el.getBoundingClientRect()
    if (box.top < 0 || box.top > window.innerHeight - 64) {
      el.scrollIntoView({ block: box.height > window.innerHeight ? 'start' : 'center' })
    }
  }, [selected, line])

  return <div className={blocks.length > 1 ? 'block-list' : undefined}>
    {blocks.map(({ block, depth, route }, index) => {
      const { block_id: id, block_type: kind, content } = block
      const active = block === selected
      const heading = kind === 'title' || kind === 'heading'
      const level = Math.min(depth + (cid === 'demo' ? 1 : 2), 6)
      const Body = heading ? headingTags[level - 1] : kind === 'quote' ? 'blockquote' : 'p'
      const body = active && stops.length ? <ReadingText key={id} passage={passage} line={line}/> :
        <Body key={id} data-block={id} className="block-content">
          {content}
        </Body>
      if (blocks.length === 1) return body
      return <div key={id} className="block-row" ref={active ? current : null}
        data-kind={kind} style={{ marginInlineStart: Math.min(depth, 4) * 0.75 + 'rem' }}>
        <a className="block-link" href={route} aria-current={active ? 'location' : undefined}
          title={id}>{String(index + 1).padStart(2, '0')} · {t(labels.get(kind) ?? '區塊')}</a>
        {body}
      </div>
    })}
  </div>
}
