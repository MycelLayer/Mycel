import { compareText } from './src/compare-text.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';

function checked(left, right, mode) {
  const runs = compareText(left, right, mode);
  for (const [side, input] of [['left', left], ['right', right]]) {
    const chars = Array.from(input);
    let cursor = 0;
    let reconstructed = '';
    for (const run of runs) {
      const span = run[side];
      assert.equal(span.start, cursor);
      assert.equal(span.text, chars.slice(span.start, span.end).join(''));
      assert.equal(Array.from(span.text).length, span.end - span.start);
      const expected = Array.from(span.text).flatMap((c, i) =>
        mode === 'ignore' && /\p{P}/u.test(c) ? [i + span.start] : []);
      assert.deepEqual(span.ignored, expected);
      reconstructed += span.text;
      cursor = span.end;
    }
    assert.equal(cursor, chars.length);
    assert.equal(reconstructed, input);
  }
  for (const run of runs) {
    const content = (span) => Array.from(span.text)
      .filter((_, i) => !span.ignored.includes(span.start + i)).join('');
    const a = content(run.left);
    const b = content(run.right);
    if (run.kind === 'equal') assert.equal(a, b);
    else if (run.kind === 'delete') assert.equal(b, '');
    else if (run.kind === 'insert') assert.equal(a, '');
    else assert.fail('unknown kind');
  }
  return runs;
}

test('empty, identical and one-sided text', () => {
  assert.deepEqual(checked('', '', 'keep'), []);
  assert.deepEqual(checked('漢𠮷', '漢𠮷', 'keep').map(r => r.kind), ['equal']);
  assert.deepEqual(checked('', '𠮷', 'keep').map(r => r.kind), ['insert']);
  assert.deepEqual(checked('𠮷', '', 'keep').map(r => r.kind), ['delete']);
});

test('middle insertion and deletion preserve context', () => {
  assert.deepEqual(checked('甲乙', '甲𠮷乙', 'keep').map(r => r.kind), ['equal','insert','equal']);
  assert.deepEqual(checked('甲𠮷乙', '甲乙', 'keep').map(r => r.kind), ['equal','delete','equal']);
});

test('changed character surrounded by equal context', () => {
  const runs = checked('甲中乙', '甲文乙', 'keep');
  assert.deepEqual(runs.map(r => r.kind), ['equal','delete','insert','equal']);
});

test('scalar offsets and combining sequences, without normalization', () => {
  const runs = checked('𠮷a\u0301終', '𠮷á終', 'keep');
  assert.equal(runs[0].left.end, 1);
  assert.ok(runs.some(r => r.kind === 'delete' && r.left.text === 'a\u0301'));
  checked('x\u0301y', 'xy', 'ignore');
});

test('Chinese and ASCII punctuation: significant only in keep mode', () => {
  const a = '，甲!𠮷。';
  const b = '甲,𠮷?';
  assert.ok(checked(a,b,'keep').some(r => r.kind !== 'equal'));
  assert.deepEqual(checked(a,b,'ignore').map(r => r.kind), ['equal']);
  assert.deepEqual(checked('，!', '?。', 'ignore').map(r => r.kind), ['equal']);
  assert.deepEqual(checked('', '。', 'ignore').map(r => r.kind), ['equal']);
});

test('symbols and whitespace remain significant in ignore mode', () => {
  assert.ok(checked('甲 + 乙', '甲乙', 'ignore').some(r => r.kind === 'delete'));
  checked('甲，乙。丙', '甲丁,乙！', 'ignore');
});

test('long near-identical input avoids a full quadratic table', () => {
  const a = '甲'.repeat(20000) + '𠮷' + '乙'.repeat(20000);
  const b = '甲'.repeat(20000) + '文' + '乙'.repeat(20000);
  assert.deepEqual(checked(a,b,'keep').map(r => r.kind), ['equal','delete','insert','equal']);
});

test('bounded-trace fallback retains a common middle', () => {
  const a = '甲'.repeat(170)+'𠮷'+'乙'.repeat(170);
  const b = '丙'.repeat(170)+'𠮷'+'丁'.repeat(170);
  const runs = checked(a,b,'keep');
  assert.ok(runs.some(r => r.kind === 'equal' && r.left.text === '𠮷'));
});

test('small edit paths agree with an independent dynamic-programming distance', () => {
  const alphabet = ['甲','乙','𠮷','!'];
  const inputs = [''];
  for (const a of alphabet) for (const b of alphabet) {
    inputs.push(a, a+b);
    for (const c of alphabet) inputs.push(a+b+c);
  }
  for (const a of new Set(inputs)) for (const b of new Set(inputs)) {
    const x = Array.from(a), y = Array.from(b);
    const row = Array.from({length: y.length+1}, (_,i) => i);
    for (const [i,c] of x.entries()) {
      let diag = row[0]; row[0] = i+1;
      for (let j=1; j<=y.length; j++) {
        const old = row[j];
        row[j] = c === y[j-1] ? diag : Math.min(row[j],row[j-1])+1;
        diag = old;
      }
    }
    const runs = checked(a,b,'keep');
    const distance = runs.reduce((n,r) => n + (r.kind==='equal' ? 0 :
      r.left.end-r.left.start+r.right.end-r.right.start),0);
    assert.equal(distance,row[y.length]);
  }
});

test('ignored punctuation does not alter shortest matching paths', () => {
  const examples = ['甲，乙。', '甲𠮷!乙', '。𠮷,', 'a\u0301!?', '𠮷', '？', ''];
  for (const a of examples) for (const b of examples) {
    const runs = checked(a, b, 'ignore');
    const filtered = compareText(a.replace(/\p{P}/gu, ''), b.replace(/\p{P}/gu, ''), 'keep');
    const cost = (segments) => segments.reduce((sum, r) => sum + (r.kind === 'equal' ? 0
      : r.left.end - r.left.start + r.right.end - r.right.start
        - r.left.ignored.length - r.right.ignored.length), 0);
    assert.equal(cost(runs), cost(filtered));
  }
});
