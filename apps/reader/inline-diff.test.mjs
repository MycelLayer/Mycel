import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { compareText } from './src/compare-text.ts'

async function loadComponent() {
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  try {
    return (await server.ssrLoadModule('/src/inline-diff.tsx')).InlineDiff
  } finally {
    await server.close()
  }
}

const InlineDiff = await loadComponent()
const labels = { insert: '新增', delete: '刪除' }

function render(left, right, mode = 'keep') {
  const runs = compareText(left, right, mode)
  const before = structuredClone(runs)
  const html = renderToStaticMarkup(createElement(InlineDiff, { runs, labels }))
  assert.deepEqual(runs, before)
  return html
}

test('equal text keeps spaces, line breaks, and literal markup', () => {
  const text = '  <b>𠮷 & e\u0301</b>\n\t尾 '
  const html = render(text, text)
  assert.doesNotMatch(html, /<(b|ins|del)\b/)
  assert.ok(html.includes('>  &lt;b&gt;𠮷 &amp; e\u0301&lt;/b&gt;\n\t尾 </span>'))
})

test('insertions and deletions have localized labels and visible signs', () => {
  const added = render('甲乙', '甲𠮷乙')
  assert.match(added, /<ins\b[^>]*><span class="inline-diff-label">新增 <\/span>/)
  assert.match(added, /aria-hidden="true">\+<\/span>𠮷<\/ins>/)
  assert.doesNotMatch(added, /<del\b/)
  const removed = render('甲e\u0301乙', '甲乙')
  assert.match(removed, /<del\b[^>]*><span class="inline-diff-label">刪除 <\/span>/)
  assert.match(removed, /aria-hidden="true">−<\/span>e\u0301<\/del>/)
  assert.doesNotMatch(removed, /<ins\b/)
})

test('a replacement preserves both source texts in run order', () => {
  const left = '𠮷舊e\u0301'
  const right = '𠮷新e\u0301'
  const html = render(left, right)
  assert.match(html, /舊<\/del><ins\b[^>]*>.*新<\/ins>/)
  for (const [side, text] of [['left', left], ['right', right]]) {
    const spans = html.matchAll(new RegExp(`data-${side}="([^"]*)"`, 'g'))
    assert.equal(Array.from(spans, match => match[1]).join(''), text)
  }
})

test('ignored punctuation stays visible outside change markup', () => {
  const kept = render('甲，乙', '甲。乙')
  assert.match(kept, /，<\/del>/)
  assert.match(kept, /。<\/ins>/)
  const ignored = render('甲，乙', '甲。乙', 'ignore')
  assert.doesNotMatch(ignored, /<(ins|del)\b/)
  assert.ok(ignored.includes('data-left="甲，乙" data-right="甲。乙">甲。乙</span>'))
  for (const [left, right] of [['甲，乙', '甲乙'], ['甲乙', '甲，乙']]) {
    const html = render(left, right, 'ignore')
    assert.doesNotMatch(html, /<(ins|del)\b/)
    assert.ok(html.includes('>甲，乙</span>'))
  }
})

test('ignored punctuation next to a replacement is never part of the edit', () => {
  const html = render('甲，舊。', '甲！新？', 'ignore')
  assert.ok(html.includes('>甲！</span>'))
  assert.match(html, /舊<\/del><span [^>]*>。<\/span><ins\b/)
  assert.match(html, /新<\/ins><span [^>]*>？<\/span>/)
})
