import assert from 'node:assert/strict'
import test from 'node:test'
import { alignBlocks } from './src/compare-blocks.ts'

function entry(id, content = id, depth = 0, revision = 'left') {
  return Object.freeze({
    block: Object.freeze({ block_id: id, content }),
    depth,
    route: '#/read/' + revision + '/' + id,
  })
}

const list = (ids, revision = 'left') =>
  Object.freeze(ids.map(id => entry(id, id, 0, revision)))

function actual(left, right) {
  const rows = alignBlocks(left, right)
  const lhs = rows.flatMap(row => row.left === null ? [] : [row.left])
  const rhs = rows.flatMap(row => row.right === null ? [] : [row.right])
  assert.equal(lhs.length, left.length)
  assert.equal(rhs.length, right.length)
  lhs.forEach((item, i) => assert.strictEqual(item, left[i]))
  rhs.forEach((item, i) => assert.strictEqual(item, right[i]))
  for (const row of rows) {
    assert.ok(row.left !== null || row.right !== null)
    if (row.left !== null && row.right !== null) {
      assert.equal(row.left.block.block_id, row.right.block.block_id)
    }
  }
  return rows
}

const idsOf = rows => rows.map(({ left, right }) => [
  left?.block.block_id ?? null, right?.block.block_id ?? null,
])

test('empty and one-sided passages preserve every entry', () => {
  const left = list(['a', 'b'])
  const right = list(['x', 'y'], 'right')
  assert.deepEqual(actual([], []), [])
  assert.deepEqual(idsOf(actual(left, [])), [['a', null], ['b', null]])
  assert.deepEqual(idsOf(actual([], right)), [[null, 'x'], [null, 'y']])
})

test('stable IDs pair even when content, routes and depth changed', () => {
  const left = Object.freeze([entry('a', 'original', 1), entry('b', 'unchanged')])
  const right = Object.freeze([entry('a', 'edited', 2, 'right'), entry('b', 'unchanged', 0, 'right')])
  const rows = actual(left, right)
  assert.deepEqual(idsOf(rows), [['a', 'a'], ['b', 'b']])
  assert.equal(rows[0].left.block.content, 'original')
  assert.equal(rows[0].right.block.content, 'edited')
  assert.equal(rows[0].right.depth, 2)
  assert.equal(rows[0].right.route, '#/read/right/a')
})

test('middle insertions and omissions do not shift subsequent matches', () => {
  const left = list(['a', 'removed', 'b', 'c'])
  const right = list(['a', 'b', 'inserted', 'c'], 'right')
  assert.deepEqual(idsOf(actual(left, right)), [
    ['a', 'a'], ['removed', null], ['b', 'b'], [null, 'inserted'], ['c', 'c'],
  ])
})

test('identical text under unrelated block IDs is not a match', () => {
  const left = Object.freeze([entry('a', 'same text')])
  const right = Object.freeze([entry('b', 'same text', 0, 'right')])
  assert.deepEqual(idsOf(actual(left, right)), [['a', null], [null, 'b']])
})

test('nested preorder entries retain their original depth and route', () => {
  const left = Object.freeze([
    entry('parent', 'p', 0), entry('child', 'c', 1),
    entry('child-note', 'note', 2), entry('sibling', 's', 0),
  ])
  const right = Object.freeze([
    entry('parent', 'p', 0, 'right'), entry('child', 'c!', 1, 'right'),
    entry('added', 'n', 1, 'right'), entry('sibling', 's', 0, 'right'),
  ])
  const rows = actual(left, right)
  assert.deepEqual(idsOf(rows), [
    ['parent', 'parent'], ['child', 'child'], ['child-note', null],
    [null, 'added'], ['sibling', 'sibling'],
  ])
  assert.equal(rows[2].left.depth, 2)
  assert.equal(rows[3].right.route, '#/read/right/added')
})

test('reorder ties choose smaller right endpoints, then earlier left chains', () => {
  const left = list(['a', 'b', 'c', 'd'])
  const right = list(['b', 'a', 'd', 'c'], 'right')
  const expected = [
    ['a', null], ['b', 'b'], ['c', null], [null, 'a'], ['d', 'd'], [null, 'c'],
  ]
  assert.deepEqual(idsOf(actual(left, right)), expected)
  assert.deepEqual(idsOf(actual(left, right)), expected)
  const repeatedLeft = list(['a', 'a'])
  const singleRight = list(['a'], 'right')
  const tied = actual(repeatedLeft, singleRight)
  assert.strictEqual(tied[0].left, repeatedLeft[0])
  assert.strictEqual(tied[0].right, singleRight[0])
  assert.strictEqual(tied[1].left, repeatedLeft[1])
  assert.equal(tied[1].right, null)
})

function optimalCount(left, right) {
  // Independent quadratic oracle used only for very small test sequences.
  const lengths = Array.from({ length: left.length + 1 },
    () => Array(right.length + 1).fill(0))
  for (let i = left.length - 1; i >= 0; i--) {
    for (let j = right.length - 1; j >= 0; j--) {
      lengths[i][j] = left[i] === right[j]
        ? 1 + lengths[i + 1][j + 1]
        : Math.max(lengths[i + 1][j], lengths[i][j + 1])
    }
  }
  return lengths[0][0]
}

test('exhaustive short sequences maximize matches, including repeated IDs', () => {
  const words = [[]]
  let level = [[]]
  for (let n = 1; n <= 4; n++) {
    level = level.flatMap(word => ['a', 'b', 'c'].map(id => [...word, id]))
    words.push(...level)
  }
  const cases = words.map(word => ({ word, entries: list(word) }))
  for (const left of cases) {
    for (const right of cases) {
      const rows = actual(left.entries, right.entries)
      const pairs = rows.filter(row => row.left !== null && row.right !== null)
      assert.equal(pairs.length, optimalCount(left.word, right.word))
    }
  }
})

test('a long unique-ID passage does not require a quadratic grid', () => {
  const ids = Array.from({ length: 30_000 }, (_, i) => 'id-' + i)
  const left = list(ids)
  const right = list(['new', ...ids], 'right')
  const rows = actual(left, right)
  assert.equal(rows.length, ids.length + 1)
  assert.equal(rows[0].left, null)
  assert.strictEqual(rows[0].right, right[0])
  assert.strictEqual(rows.at(-1).left, left.at(-1))
  assert.strictEqual(rows.at(-1).right, right.at(-1))
})
