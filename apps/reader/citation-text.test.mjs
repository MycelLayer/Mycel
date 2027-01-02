import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'

// Resolve the Reader's extensionless TypeScript imports as the app does.
const source = fileURLToPath(new URL('./src/citation-text.ts', import.meta.url))
const { module: { citationText } } = await runnerImport(source, { configFile: false })

const passage = Object.freeze(['source/one', 'doc%2F', 'rev:初?#', 'blk:𠮷'])
const pinned = '#/read/source%2Fone/doc%252F/rev%3A%E5%88%9D%3F%23/blk%3A%F0%A0%AE%B7'

test('quotes exactly and pins the resolved revision without the old query or profile', () => {
  const page = new URL('https://reader.example/books/?old=1#/profile/north?line=9')
  const original = page.href
  const quote = '  첫 줄\r\n\n“cafe\u0301” 📖  '
  assert.equal(citationText('Book A', quote, passage, page),
    `Book A\n${quote}\nrev:初?#\nhttps://reader.example/books/${pinned}`)
  assert.equal(page.href, original)
})

test('file citations include only the pinned fragment on the last line', () => {
  const page = new URL('file:///private/book.html?old=1#/profile/south')
  assert.equal(citationText('卷一', '文本', passage, page), `卷一\n文本\nrev:初?#\n${pinned}`)
})

test('requires a label and exactly four nonempty IDs', () => {
  const page = new URL('https://reader.example/')
  for (const label of ['', ' \t\n']) {
    assert.throws(() => citationText(label, 'text', passage, page), RangeError)
  }
  for (const ids of [passage.slice(1), [...passage, 'extra'], Array(4),
    ...passage.map((_, i) => passage.with(i, ''))]) {
    assert.throws(() => citationText('Book', 'text', ids, page), RangeError)
  }
})
