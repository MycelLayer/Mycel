import { compareText } from './src/compare-text.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';

// The selector and the two pictographs each occupy two UTF-16 code units.
const original = { text: '漢\u{E0100}，、👩\u200D💻。', punctuation: [2, 3, 7] };

function checkSide(runs, side, source, mode) {
  const scalars = Array.from(source.text);
  const indexes = mode === 'ignore' ? source.punctuation : [];
  let cursor = 0;
  let edits = '';
  for (const run of runs) {
    const { start, end, text, ignored } = run[side];
    assert.equal(start, cursor);
    assert.ok(start <= end && end <= scalars.length);
    assert.equal(text, scalars.slice(start, end).join(''));
    assert.deepEqual(ignored, indexes.filter(i => start <= i && i < end));
    if (run.kind !== 'equal' && text) {
      assert.equal(run.kind, side === 'left' ? 'delete' : 'insert');
      edits += text;
    }
    cursor = end;
  }
  assert.equal(cursor, scalars.length);
  assert.equal(runs.map(run => run[side].text).join(''), source.text);
  return edits;
}

function compareBoth(other, mode, removed, added) {
  for (const [left, right, del, ins] of [
    [original, other, removed, added],
    [other, original, added, removed],
  ]) {
    const runs = compareText(left.text, right.text, mode);
    if (!del && !ins) assert.ok(runs.every(run => run.kind === 'equal'));
    assert.equal(checkSide(runs, 'left', left, mode), del);
    assert.equal(checkSide(runs, 'right', right, mode), ins);
  }
}

test('only the adjacent punctuation edits disappear in ignore mode', () => {
  const other = { text: '漢\u{E0100}；👩\u200D💻！', punctuation: [2, 6] };
  compareBoth(other, 'keep', '，、。', '；！');
  compareBoth(other, 'ignore', '', '');
});

test('a different variation selector and a missing joiner each change one scalar', () => {
  const selector = { text: '漢\u{E0101}，、👩\u200D💻。', punctuation: [2, 3, 7] };
  const noJoiner = { text: '漢\u{E0100}，、👩💻。', punctuation: [2, 3, 6] };
  for (const mode of ['keep', 'ignore']) {
    compareBoth(selector, mode, '\u{E0100}', '\u{E0101}');
    compareBoth(noJoiner, mode, '\u200D', '');
  }
});
