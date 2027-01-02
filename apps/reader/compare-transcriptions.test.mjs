import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { compareText } from './src/compare-text.ts';

const editions = JSON.parse(readFileSync(
  new URL('../reader-export/fixture/daodejing.json', import.meta.url), 'utf8',
));

function transcription(id) {
  const record = editions.find(({ patch }) => patch.doc_id === 'doc:daodejing-01'
    && patch.ops.some(op => op.metadata?.source?.id === id));
  assert.ok(record, `missing transcription: ${id}`);
  const block = record.patch.ops.find(op => op.new_block?.block_id === 'blk:source');
  assert.ok(block, `missing source block: ${id}`);
  return block.new_block.content;
}

// R2.6, pair D. Either the comma or 欲 can be the common part of a shortest edit.
test('the Wang Bi and Fu Yi comma shift disappears in ignore mode, but line breaks remain edits', () => {
  const wang = transcription('ddj-wang-bi');
  const fu = transcription('ddj-fu-yi');
  const left = Array.from(wang);
  const right = Array.from(fu);
  const leftComma = left.findIndex((c, i) => c === '，' && left[i - 2] === '無' && left[i - 1] === '欲');
  const rightComma = right.findIndex((c, i) => c === '，' && right[i - 1] === '無' && right[i + 1] === '欲');
  assert.ok(leftComma >= 0, 'expected the Wang Bi comma after 欲');
  assert.ok(rightComma >= 0, 'expected the Fu Yi comma after 無');

  const breaks = left.flatMap((c, i) => c === '\n' ? [i] : []);
  assert.ok(breaks.length > 0);
  assert.ok(!right.includes('\n'));
  for (const mode of ['keep', 'ignore']) {
    const runs = compareText(wang, fu, mode);
    for (const [side, text, comma, yu] of [
      ['left', wang, leftComma, leftComma - 1],
      ['right', fu, rightComma, rightComma + 1],
    ]) {
      assert.equal(runs.map(run => run[side].text).join(''), text);
      const ignored = runs.flatMap(run => run[side].ignored);
      assert.equal(ignored.includes(comma), mode === 'ignore');
      assert.ok(!ignored.includes(yu));

      const kind = side === 'left' ? 'delete' : 'insert';
      const edited = i => runs.some(run =>
        run.kind === kind && run[side].start <= i && i < run[side].end);
      assert.equal(edited(comma) || edited(yu), mode === 'keep');
      if (side === 'left') {
        for (const i of breaks) assert.ok(edited(i) && !ignored.includes(i));
      }
    }
  }
});
