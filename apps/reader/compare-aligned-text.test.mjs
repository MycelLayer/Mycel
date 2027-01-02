import assert from 'node:assert/strict'
import test from 'node:test'
import { alignBlocks } from './src/compare-blocks.ts'
import { compareText } from './src/compare-text.ts'

const entry = (block_id, content) => ({ block: { block_id, content } })
const original = [
  entry('intro', '序'),
  entry('aside', '山、吉野！'),
  entry('line', '山，𠮷野。'),
]
const revised = [entry('intro', '序'), entry('line', '山、吉野！')]

function changedText(runs, kind, side) {
  return runs.filter(run => run.kind === kind).flatMap(run => {
    const span = run[side]
    return Array.from(span.text).filter((_, i) => !span.ignored.includes(span.start + i))
  }).join('')
}

for (const mode of ['keep', 'ignore']) {
  const oldEdit = mode === 'keep' ? '，𠮷。' : '𠮷'
  const newEdit = mode === 'keep' ? '、吉！' : '吉'
  for (const [direction, left, right, deleted, inserted] of [
    ['forward', original, revised, oldEdit, newEdit],
    ['reverse', revised, original, newEdit, oldEdit],
  ]) {
    test(`${direction} (${mode}): the extra paragraph cannot steal the final edit`, () => {
      // The aside has exactly the revised text, but a different block ID.
      const rows = alignBlocks(left, right)
      const aside = original[1]
      assert.deepEqual(rows, [
        { left: left[0], right: right[0] },
        direction === 'forward' ? { left: aside, right: null } : { left: null, right: aside },
        { left: left.at(-1), right: right.at(-1) },
      ])

      for (const { left, right } of [rows[0], rows[2]]) {
        const runs = compareText(left.block.content, right.block.content, mode)
        const edited = left.block.block_id === 'line'
        assert.equal(changedText(runs, 'delete', 'left'), edited ? deleted : '')
        assert.equal(changedText(runs, 'insert', 'right'), edited ? inserted : '')
        for (const [side, source] of [['left', left], ['right', right]]) {
          const spans = runs.map(run => run[side])
          assert.equal(spans.map(span => span.text).join(''), source.block.content)
          assert.deepEqual(spans.flatMap(span => span.ignored),
            edited && mode === 'ignore' ? [1, 4] : [])
        }
      }
    })
  }
}
