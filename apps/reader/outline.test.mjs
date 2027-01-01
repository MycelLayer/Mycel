import assert from 'node:assert/strict'
import { test } from 'node:test'
import { outline } from './src/outline.ts'

test('Git stops point into the original CRLF text and skip both kinds of fence', () => {
  const text = [
    '𠮷野',
    '## Start',
    '````md',
    '### Example',
    '```',
    '#### Still fenced',
    '````',
    '   ### Middle',
    '~~~',
    '## Another example',
    '~~~',
    '###### End',
  ].join('\r\n')

  assert.deepEqual(outline(text, 'git'), [
    { line: 2, offset: text.indexOf('## Start'), level: 2, title: 'Start' },
    { line: 8, offset: text.indexOf('   ### Middle'), level: 3, title: 'Middle' },
    { line: 12, offset: text.indexOf('###### End'), level: 6, title: 'End' },
  ])
})

test('silk previews count blank lines and keep the twelfth scalar intact', () => {
  const preview = '一二三四五六七八九十甲𠮷'
  const text = `\n${preview}乙\n  \n${preview}`

  assert.deepEqual(outline(text, 'ddj-mawangdui-a'), [
    { line: 2, offset: 1, level: 2, title: `第 94 行 · ${preview}…` },
    { line: 4, offset: text.lastIndexOf(preview), level: 2, title: `第 96 行 · ${preview}` },
  ])
})
